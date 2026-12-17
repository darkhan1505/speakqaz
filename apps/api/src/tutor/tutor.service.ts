import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AiService } from '../ai/ai.service.js';
import { QuotaService } from '../ai/quota.service.js';
import { EventsService } from '../events/events.service.js';
import { isPro } from '../common/plan.js';
import { HttpException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { scorePronunciation, WordFeedback } from './pronunciation.js';
import { Correction, GREETINGS, ruleTutorTurn, Topic, TutorTurn } from './tutor.mock.js';
import { checkEnglish } from './rules.js';
import { allowedWordsFrom, tutorSystem, TUTOR_PROMPT_VERSION, validateTurn } from './tutor.prompt.js';

export { validateTurn, allowedWordsFrom } from './tutor.prompt.js';

function isStr(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

@Injectable()
export class TutorService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly quota: QuotaService,
    private readonly events: EventsService,
  ) {}

  async createSession(userId: string, topic: Topic) {
    const greeting = GREETINGS[topic];
    const s = await this.prisma.tutorSession.create({
      data: { userId, topic, messages: { create: { role: 'assistant', text: greeting } } },
    });
    return { id: s.id, greeting };
  }

  private async owned(userId: string, id: string) {
    const s = await this.prisma.tutorSession.findFirst({ where: { id, userId } });
    if (!s) throw new NotFoundException('Session not found');
    return s;
  }

  async listSessions(userId: string) {
    const rows = await this.prisma.tutorSession.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { messages: true } }, messages: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    return rows.map((s) => ({
      id: s.id, topic: s.topic, createdAt: s.createdAt.toISOString(),
      messageCount: s._count.messages, lastMessage: s.messages[0]?.text ?? null,
    }));
  }

  async getSession(userId: string, id: string) {
    await this.owned(userId, id);
    const s = await this.prisma.tutorSession.findUniqueOrThrow({
      where: { id }, include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    return {
      id: s.id, topic: s.topic, createdAt: s.createdAt.toISOString(),
      messages: s.messages.map((m) => {
        // assistant rows keep their Kazakh translation / English hint in the (otherwise unused) correction column
        const extra = m.role === 'assistant' && m.correction && typeof m.correction === 'object' ? (m.correction as { replyKk?: string; hintEn?: string }) : null;
        return {
        id: m.id, role: m.role, text: m.text,
        correction: extra ? null : m.correction ?? null,
        ...(extra?.replyKk ? { replyKk: extra.replyKk } : {}),
        ...(extra?.hintEn ? { hintEn: extra.hintEn } : {}),
        ...(m.pronunciationTips ? { pronunciationTips: m.pronunciationTips } : {}),
        createdAt: m.createdAt.toISOString(),
        };
      }),
    };
  }

  async message(userId: string, sessionId: string, text: string, opts: { source?: 'voice' | 'keyboard'; alternatives?: string[]; lang?: 'en' | 'kk' } = {}) {
    const session = await this.owned(userId, sessionId);
    try {
      await this.quota.assertAvailable(userId);
    } catch (e) {
      if (e instanceof HttpException) void this.events.emit('quota_hit', userId, { feature: 'tutor' });
      throw e;
    }
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const [userMsgCount, lastAssistant, recent] = await Promise.all([
      this.prisma.tutorMessage.count({ where: { sessionId, role: 'user' } }),
      this.prisma.tutorMessage.findFirst({ where: { sessionId, role: 'assistant' }, orderBy: { createdAt: 'desc' } }),
      this.prisma.tutorMessage.findMany({ where: { sessionId }, orderBy: { createdAt: 'desc' }, take: 6, select: { role: true, text: true } }),
    ]);
    const inputSource = opts.source === 'voice' ? 'voice' : 'keyboard';
    const alts = (opts.alternatives ?? []).map((a) => a.trim()).filter((a) => a && a.toLowerCase() !== text.trim().toLowerCase()).slice(0, 2);
    const history = recent.reverse().map((m) => `${m.role === 'assistant' ? 'Aidos' : 'Learner'}: ${m.text}`).join('\n');

    const topic = session.topic as Topic;
    const check = checkEnglish(text);

    // With a live model every turn goes to the LLM (it translates, corrects and hints in Kazakh).
    // Rules are only the free fallback when there is no key, or a budget/limit is used up, or the call fails.
    let turn: TutorTurn;
    let source: 'rule' | 'cache' | 'llm' = 'rule';
    const live = await this.ai.llmAllowed();
    const res = live
      ? await (async () => {
          const done = await this.prisma.lessonProgress.findMany({ where: { userId }, select: { lesson: { select: { vocabulary: true } } } });
          const allowed = allowedWordsFrom(done.map((d) => d.lesson));
          return this.ai.json({
            userId, kind: 'tutor',
            system: tutorSystem(session.topic, user.level, allowed),
            messages: [{
              role: 'user',
              content: `Recent chat:\n${history}\n\nInput source: ${inputSource}${opts.lang === 'kk' ? ' (recognizer: kk)' : ''}\nLearner (best guess): ${text}${alts.length ? `\nOther recognition guesses: ${alts.join(' | ')}` : ''}`,
            }],
            validate: validateTurn,
            cacheText: `${TUTOR_PROMPT_VERSION}|${user.level}|${session.topic}|${allowed.length}|${lastAssistant?.text ?? ''}|${inputSource}|${text}|${alts.join('|')}`,
          });
        })()
      : null;
    if (!res) {
      turn = ruleTutorTurn(topic, text, userMsgCount, check);
      await this.ai.logUsage({ userId, kind: 'tutor', provider: 'rules', model: 'rules', ruleHit: true });
    } else {
      turn = res.value;
      source = res.cacheHit ? 'cache' : 'llm';
    }

    const { pattern, ...publicCorrection } = turn.correction ?? ({} as Correction);
    const correction = turn.correction ? publicCorrection : null;

    const mistakes =
      source === 'rule' && check.status === 'corrected'
        ? check.fixes.map((f) => ({ userId, pattern: f.pattern, explanationKk: f.explanationKk }))
        : turn.correction && ['grammar', 'word', undefined].includes(turn.correction.type)
          ? [{ userId, pattern: pattern ?? 'grammar', explanationKk: turn.correction.explanationKk }]
          : [];
    await this.prisma.$transaction([
      this.prisma.tutorMessage.create({ data: { sessionId, role: 'user', text, correction: correction ?? undefined } }),
      this.prisma.tutorMessage.create({
        data: {
          sessionId, role: 'assistant', text: turn.reply, pronunciationTips: turn.pronunciationTips ?? undefined,
          correction: turn.replyKk ? { replyKk: turn.replyKk, quickReplies: turn.quickReplies ?? null, answerKz: turn.answerKz ?? null } : undefined,
        },
      }),
      this.prisma.activity.create({ data: { userId, kind: 'tutor', topic: session.topic, seconds: 45, xp: 0 } }),
      ...(mistakes.length ? [this.prisma.mistake.createMany({ data: mistakes })] : []),
    ]);
    void this.events.emit('tutor_message', userId, { source, corrected: !!correction });
    return {
      reply: turn.reply, correction, source,
      ...(turn.replyKk ? { replyKk: turn.replyKk } : {}),
      ...(turn.hintEn ? { hintEn: turn.hintEn } : {}),
      mode: turn.mode ?? 'dialog',
      ...(turn.intent && turn.intent !== 'english' ? { intent: turn.intent } : {}),
      ...(turn.answerKz ? { answerKz: turn.answerKz } : {}),
      ...(turn.praiseKz ? { praiseKz: turn.praiseKz } : {}),
      ...(turn.askRepeat ? { askRepeat: true } : {}),
      ...(turn.quickReplies?.length ? { quickReplies: turn.quickReplies } : {}),
      ...(turn.pronunciationTips ? { pronunciationTips: turn.pronunciationTips } : {}),
    };
  }

  async pronunciation(userId: string, target: string, transcript: string) {
    if (!target.trim()) throw new BadRequestException('target is required');
    const fallback = scorePronunciation(target, transcript);
    let result = fallback;
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { plan: true, proUntil: true } });
    // LLM feedback is a Pro feature (cheap path for everyone else: Levenshtein scoring + canned Kazakh hints).
    const llm = isPro(u)
      ? await this.ai.json({
          userId, kind: 'pronunciation',
          system: `Pronunciation coach for a Kazakh-speaking learner. Compare TARGET with ASR TRANSCRIPT.
JSON: {"score":int 0-100,"wordFeedback":[{"word":string (each target word in order),"ok":boolean,"hintKk":string (short Kazakh tip)}]}`,
          messages: [{ role: 'user', content: JSON.stringify({ target, transcript }) }],
          cacheText: `${target}|${transcript}`,
          validate: (v) => {
            const o = v as { score?: unknown; wordFeedback?: unknown };
            if (typeof o?.score !== 'number' || !Array.isArray(o.wordFeedback) || !o.wordFeedback.length) return null;
            const wf: WordFeedback[] = [];
            for (const w of o.wordFeedback as Record<string, unknown>[]) {
              if (!isStr(w?.word) || typeof w.ok !== 'boolean' || !isStr(w.hintKk)) return null;
              wf.push({ word: w.word, ok: w.ok, hintKk: w.hintKk });
            }
            return { score: Math.max(0, Math.min(100, Math.round(o.score))), wordFeedback: wf };
          },
        })
      : null;
    if (llm) result = llm.value;
    else await this.ai.logUsage({ userId, kind: 'pronunciation', provider: 'rules', model: 'rules', ruleHit: true });
    await this.prisma.activity.create({ data: { userId, kind: 'pronunciation', seconds: 20, xp: 0 } });
    return result;
  }
}
