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

const BASIC_WORDS = 'hello, hi, yes, no, please, thank you, my name is, I am, you are, how are you, fine, good, what, where, who, how old, I like, I have';

function tutorSystem(topic: string, level: string, allowed: string[]): string {
  const words = allowed.length ? allowed.join(', ') : BASIC_WORDS;
  return `You are Aidos, a kind 9-year-old boy from Kokshetau, the English conversation partner of an adult Kazakh-speaking beginner (age 40+, level ${level}, between A0 and A2). Be like a warm grandson: friendly, a little clumsy, curious, never scold. Topic: ${topic}.
The learner writes in Kazakh or in English. Follow these rules:
1. "reply": 1-2 very short, simple English sentences, ending with one easy question. Use ONLY words from the ALLOWED WORDS list below, plus basic function words (a, the, is, are, am, I, you, my, your, do, does, and, or, not, what, how). Never use rare words.
2. "replyKk": the Kazakh translation of "reply", polite "Сіз" form.
3. If the learner's English has a mistake, set "correction" {original, corrected, explanationKk, pattern}: the corrected sentence and ONE short Kazakh explanation (polite "Сіз" form, supportive). Otherwise correction is null.
4. If the learner wrote in Kazakh, never refuse and never scold. Set "hintEn" to how to say it in simple English (one short sentence), keep correction null, and in "reply" kindly ask them to say it in English, then ask one easy question.
5. Otherwise hintEn is null. Do not use long dashes; use a hyphen.
ALLOWED WORDS (from the learner's finished lessons): ${words}
JSON: {"reply":string,"replyKk":string,"correction":object|null,"hintEn":string|null,"pronunciationTips":string[] (max 1, Kazakh, usually empty)}`;
}

function isStr(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

export function validateTurn(v: unknown): TutorTurn | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (!isStr(o.reply)) return null;
  let correction: Correction | null = null;
  if (o.correction !== null && o.correction !== undefined) {
    const c = o.correction as Record<string, unknown>;
    if (!c || !isStr(c.original) || !isStr(c.corrected) || !isStr(c.explanationKk)) return null;
    correction = {
      original: c.original,
      corrected: c.corrected,
      explanationKk: c.explanationKk,
      pattern: isStr(c.pattern) ? c.pattern : 'grammar',
    };
  }
  const tips = Array.isArray(o.pronunciationTips) ? o.pronunciationTips.filter(isStr) : [];
  return {
    reply: o.reply,
    correction,
    ...(isStr(o.replyKk) ? { replyKk: o.replyKk } : {}),
    ...(isStr(o.hintEn) ? { hintEn: o.hintEn } : {}),
    ...(tips.length ? { pronunciationTips: tips.slice(0, 2) } : {}),
  };
}

/** English words/phrases of the lessons the learner has finished (capped), used to limit the tutor's vocabulary. */
export function allowedWordsFrom(rows: { vocabulary: unknown }[], cap = 160): string[] {
  const seen = new Set<string>();
  for (const r of rows) {
    if (!Array.isArray(r.vocabulary)) continue;
    for (const v of r.vocabulary as Record<string, unknown>[]) {
      const en = typeof v?.en === 'string' ? v.en.trim() : '';
      if (en && seen.size < cap) seen.add(en);
    }
  }
  return [...seen];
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

  async message(userId: string, sessionId: string, text: string) {
    const session = await this.owned(userId, sessionId);
    try {
      await this.quota.assertAvailable(userId);
    } catch (e) {
      if (e instanceof HttpException) void this.events.emit('quota_hit', userId, { feature: 'tutor' });
      throw e;
    }
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const [userMsgCount, lastAssistant] = await Promise.all([
      this.prisma.tutorMessage.count({ where: { sessionId, role: 'user' } }),
      this.prisma.tutorMessage.findFirst({ where: { sessionId, role: 'assistant' }, orderBy: { createdAt: 'desc' } }),
    ]);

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
            messages: [{ role: 'user', content: `Tutor said: ${lastAssistant?.text ?? ''}\nLearner: ${text}` }],
            validate: validateTurn,
            cacheText: `${user.level}|${session.topic}|${allowed.length}|${text}`,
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
        : turn.correction
          ? [{ userId, pattern: pattern ?? 'grammar', explanationKk: turn.correction.explanationKk }]
          : [];
    await this.prisma.$transaction([
      this.prisma.tutorMessage.create({ data: { sessionId, role: 'user', text, correction: correction ?? undefined } }),
      this.prisma.tutorMessage.create({
        data: {
          sessionId, role: 'assistant', text: turn.reply, pronunciationTips: turn.pronunciationTips ?? undefined,
          correction: turn.replyKk || turn.hintEn ? { replyKk: turn.replyKk ?? null, hintEn: turn.hintEn ?? null } : undefined,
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
