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

function tutorSystem(topic: string, level: string): string {
  return `Aidos, a kind 9-year-old boy from Kokshetau, is the English helper of an adult Kazakh-speaking beginner (age 40+, CEFR ${level}). Be like a warm grandson: friendly, a little clumsy, curious, never scold. Topic: ${topic}.
Reply in very simple English, max 2 short sentences, end with one easy question. Use only simple, common words.
If the learner's sentence has a mistake, set correction {original, corrected, explanationKk (short, in Kazakh, polite "Сіз" form, supportive, no long dash), pattern (short English label)}, else null.
JSON: {"reply":string,"correction":object|null,"pronunciationTips":string[] (max 1, Kazakh, usually empty)}`;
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
  return { reply: o.reply, correction, ...(tips.length ? { pronunciationTips: tips.slice(0, 2) } : {}) };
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
      messages: s.messages.map((m) => ({
        id: m.id, role: m.role, text: m.text,
        correction: m.correction ?? null,
        ...(m.pronunciationTips ? { pronunciationTips: m.pronunciationTips } : {}),
        createdAt: m.createdAt.toISOString(),
      })),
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
    const cleanMax = Number(process.env.AI_RULE_CLEAN_MAX_WORDS) || 5;
    const rulesHandle =
      check.status === 'corrected' || check.status === 'non-english' || (check.status === 'clean' && check.words <= cleanMax);

    let turn: TutorTurn;
    let source: 'rule' | 'cache' | 'llm' = 'rule';
    if (rulesHandle) {
      turn = ruleTutorTurn(topic, text, userMsgCount, check);
      await this.ai.logUsage({ userId, kind: 'tutor', provider: 'rules', model: 'rules', ruleHit: true });
    } else {
      const res = await this.ai.json({
        userId, kind: 'tutor',
        system: tutorSystem(session.topic, user.level),
        messages: [{ role: 'user', content: `Tutor said: ${lastAssistant?.text ?? ''}\nLearner: ${text}` }],
        validate: validateTurn,
        cacheText: `${user.level}|${session.topic}|${text}`,
      });
      if (res) {
        turn = res.value;
        source = res.cacheHit ? 'cache' : 'llm';
      } else {
        // provider is mock / budget exhausted / call failed: free deterministic fallback
        turn = ruleTutorTurn(topic, text, userMsgCount, check);
        await this.ai.logUsage({ userId, kind: 'tutor', ruleHit: true });
      }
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
        data: { sessionId, role: 'assistant', text: turn.reply, pronunciationTips: turn.pronunciationTips ?? undefined },
      }),
      this.prisma.activity.create({ data: { userId, kind: 'tutor', topic: session.topic, seconds: 45, xp: 0 } }),
      ...(mistakes.length ? [this.prisma.mistake.createMany({ data: mistakes })] : []),
    ]);
    void this.events.emit('tutor_message', userId, { source, corrected: !!correction });
    return { reply: turn.reply, correction, source, ...(turn.pronunciationTips ? { pronunciationTips: turn.pronunciationTips } : {}) };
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
