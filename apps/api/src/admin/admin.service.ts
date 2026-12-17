import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { LEVELS } from '../common/levels.js';
import { PlansService } from '../plans/plans.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiService } from '../ai/ai.service.js';
import { LeaguesService } from '../social/leagues.service.js';
import { weekStart } from '../common/time.js';
import { validateExercises, validateVocabulary } from './validation.js';

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const sod = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const round = (n: number, p = 4) => Math.round(n * 10 ** p) / 10 ** p;

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly plans: PlansService,
    private readonly ai: AiService,
    private readonly leagues: LeaguesService,
  ) {}

  // ---- lessons ----
  async createLesson(b: Record<string, any>) {
    const id = String(b.id ?? '').trim();
    if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(id)) throw new BadRequestException('id must be a lowercase slug');
    if (await this.prisma.lesson.findUnique({ where: { id } })) throw new ConflictException('Lesson id exists');
    const order = b.order ?? ((await this.prisma.lesson.aggregate({ _max: { order: true } }))._max.order ?? 0) + 1;
    if (await this.prisma.lesson.findUnique({ where: { order } })) throw new ConflictException('Lesson order exists');
    return this.prisma.lesson.create({ data: { id, ...this.lessonData(id, { ...b, order }) } });
  }

  async updateLesson(id: string, b: Record<string, any>) {
    const cur = await this.prisma.lesson.findUnique({ where: { id } });
    if (!cur) throw new NotFoundException('Lesson not found');
    if (b.order !== undefined && b.order !== cur.order && (await this.prisma.lesson.findUnique({ where: { order: b.order } }))) {
      throw new ConflictException('Lesson order exists');
    }
    return this.prisma.lesson.update({ where: { id }, data: this.lessonData(id, b, true) });
  }

  async deleteLesson(id: string) {
    if (!(await this.prisma.lesson.findUnique({ where: { id } }))) throw new NotFoundException('Lesson not found');
    await this.prisma.lesson.delete({ where: { id } });
    return { ok: true };
  }

  private lessonData(id: string, b: Record<string, any>, partial = false) {
    const errs: string[] = [];
    const d: Record<string, unknown> = {};
    const str = (k: string, req = true) => {
      if (b[k] === undefined) { if (req && !partial) errs.push(`${k} is required`); return; }
      if (typeof b[k] !== 'string' || !b[k].trim()) errs.push(`${k} must be a non-empty string`);
      else d[k] = b[k];
    };
    str('title'); str('titleKk'); str('topic');
    if (b.level !== undefined || !partial) {
      if (!LEVELS.includes(b.level)) errs.push(`level must be one of ${LEVELS.join(', ')}`);
      else d.level = b.level;
    }
    if (b.order !== undefined) { if (!Number.isInteger(b.order) || b.order < 1) errs.push('order must be a positive integer'); else d.order = b.order; }
    if (b.durationMin !== undefined || !partial) {
      if (!Number.isInteger(b.durationMin) || b.durationMin < 1 || b.durationMin > 120) errs.push('durationMin must be an integer 1-120');
      else d.durationMin = b.durationMin;
    }
    if (b.videoUrl !== undefined) d.videoUrl = b.videoUrl === null || b.videoUrl === '' ? null : String(b.videoUrl);
    if (errs.length) throw new BadRequestException({ message: errs });
    if (b.vocabulary !== undefined || !partial) d.vocabulary = validateVocabulary(b.vocabulary ?? []);
    if (b.exercises !== undefined || !partial) d.exercises = validateExercises(id, b.exercises);
    return d as any;
  }

  // ---- placement questions ----
  private qData(b: Record<string, any>, partial: boolean) {
    const errs: string[] = [];
    const d: Record<string, unknown> = {};
    if (b.prompt !== undefined || !partial) { if (typeof b.prompt !== 'string' || !b.prompt.trim()) errs.push('prompt is required'); else d.prompt = b.prompt; }
    if (b.level !== undefined || !partial) { if (!LEVELS.includes(b.level)) errs.push(`level must be one of ${LEVELS.join(', ')}`); else d.level = b.level; }
    if (b.options !== undefined || !partial) {
      if (!Array.isArray(b.options) || b.options.length < 2 || !b.options.every((o: unknown) => typeof o === 'string' && o.trim())) errs.push('options must be >= 2 non-empty strings');
      else d.options = b.options;
    }
    if (b.answer !== undefined || !partial) { if (!Number.isInteger(b.answer) || b.answer < 0) errs.push('answer must be an option index'); else d.answer = b.answer; }
    return { d, errs };
  }

  async createQuestion(b: Record<string, any>) {
    const { d, errs } = this.qData(b, false);
    if (!errs.length && (d.answer as number) >= (d.options as unknown[]).length) errs.push('answer index out of range');
    if (errs.length) throw new BadRequestException({ message: errs });
    const id = b.id ?? ((await this.prisma.testQuestion.aggregate({ _max: { id: true } }))._max.id ?? 0) + 1;
    if (await this.prisma.testQuestion.findUnique({ where: { id } })) throw new ConflictException('Question id exists');
    return this.prisma.testQuestion.create({ data: { id, ...(d as any) } });
  }

  async updateQuestion(id: number, b: Record<string, any>) {
    const cur = await this.prisma.testQuestion.findUnique({ where: { id } });
    if (!cur) throw new NotFoundException('Question not found');
    const { d, errs } = this.qData(b, true);
    const opts = (d.options ?? cur.options) as unknown[];
    const ans = (d.answer ?? cur.answer) as number;
    if (!errs.length && ans >= opts.length) errs.push('answer index out of range');
    if (errs.length) throw new BadRequestException({ message: errs });
    return this.prisma.testQuestion.update({ where: { id }, data: d as any });
  }

  async deleteQuestion(id: number) {
    if (!(await this.prisma.testQuestion.findUnique({ where: { id } }))) throw new NotFoundException('Question not found');
    await this.prisma.testQuestion.delete({ where: { id } });
    return { ok: true };
  }

  listQuestions() {
    return this.prisma.testQuestion.findMany({ orderBy: { id: 'asc' } });
  }

  // ---- users ----
  async grantPro(userId: string, days: number) {
    if (!(await this.prisma.user.findUnique({ where: { id: userId } }))) throw new NotFoundException('User not found');
    return this.plans.grantPro(userId, days);
  }

  async setRole(userId: string, role: string) {
    if (!(await this.prisma.user.findUnique({ where: { id: userId } }))) throw new NotFoundException('User not found');
    return this.prisma.user.update({ where: { id: userId }, data: { role }, select: { id: true, email: true, role: true } });
  }

  async listUsers(q?: string) {
    const rows = await this.prisma.user.findMany({
      where: q ? { OR: [{ email: { contains: q, mode: 'insensitive' } }, { name: { contains: q, mode: 'insensitive' } }] } : {},
      orderBy: { createdAt: 'desc' }, take: 100,
      select: { id: true, name: true, email: true, role: true, plan: true, proUntil: true, level: true, createdAt: true },
    });
    return rows;
  }

  closeLeagueWeek(ws?: string) {
    return this.leagues.closeWeek(ws ? new Date(ws) : weekStart());
  }

  // ---- AI usage ----
  async usage(days = 14) {
    const since = sod(new Date(Date.now() - (days - 1) * 86400000));
    const rows = await this.prisma.aiUsage.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, inputTokens: true, outputTokens: true, estCostUsd: true, cacheHit: true, ruleHit: true, provider: true, kind: true } });
    const byDay = new Map<string, any>();
    for (let i = 0; i < days; i++) {
      const k = dayKey(new Date(since.getTime() + i * 86400000));
      byDay.set(k, { date: k, calls: 0, llmCalls: 0, cacheHits: 0, ruleHits: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 });
    }
    const tot = { calls: 0, llmCalls: 0, cacheHits: 0, ruleHits: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };
    const byKind: Record<string, number> = {};
    for (const r of rows) {
      const d = byDay.get(dayKey(r.createdAt));
      const llm = !r.cacheHit && !r.ruleHit;
      for (const t of [d, tot]) {
        if (!t) continue;
        t.calls++; t.inputTokens += r.inputTokens; t.outputTokens += r.outputTokens; t.costUsd += r.estCostUsd;
        if (r.cacheHit) t.cacheHits++; else if (r.ruleHit) t.ruleHits++; else t.llmCalls++;
      }
      if (llm) byKind[r.kind] = (byKind[r.kind] ?? 0) + 1;
    }
    const rate = (n: number, of: number) => (of ? round(n / of, 3) : 0);
    const fin = (t: any) => ({ ...t, costUsd: round(t.costUsd, 6), cacheHitRate: rate(t.cacheHits, t.calls), ruleHitRate: rate(t.ruleHits, t.calls), llmRate: rate(t.llmCalls, t.calls) });
    return {
      provider: this.ai.providerName, model: this.ai.provider.model,
      dailyBudgetUsd: Number(process.env.AI_DAILY_BUDGET_USD) || null, spentTodayUsd: round(await this.ai.spentToday(true), 6),
      llmCallsByKind: byKind, totals: fin(tot), days: [...byDay.values()].map(fin),
    };
  }

  // ---- metrics ----
  async metrics(days = 30) {
    days = Math.max(1, Math.min(90, days));
    const now = new Date();
    const today = sod(now);
    const since = sod(new Date(today.getTime() - (days - 1) * 86400000));
    const cohortSince = new Date(today.getTime() - (days + 7) * 86400000);

    const [totalUsers, newUsers, acts, evs, planCounts, roleRows, tutorActs, evFunnel, lessonsCompleted] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.findMany({ where: { createdAt: { gte: cohortSince } }, select: { id: true, createdAt: true } }),
      this.prisma.activity.findMany({ where: { createdAt: { gte: cohortSince } }, select: { userId: true, createdAt: true } }),
      this.prisma.event.findMany({ where: { createdAt: { gte: cohortSince }, userId: { not: null } }, select: { userId: true, createdAt: true } }),
      Promise.all([
        this.prisma.user.count({ where: { plan: 'pro', OR: [{ proUntil: null }, { proUntil: { gt: now } }] } }),
        this.prisma.user.count({ where: { plan: 'pro', proUntil: null } }),
      ]),
      this.prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
      this.prisma.activity.findMany({ where: { kind: 'tutor', createdAt: { gte: since } }, select: { userId: true, seconds: true } }),
      this.prisma.event.findMany({ where: { name: { in: ['lesson_start', 'lesson_complete'] }, createdAt: { gte: since }, userId: { not: null } }, select: { name: true, userId: true, props: true } }),
      this.prisma.lessonProgress.count({ where: { completedAt: { gte: since } } }),
    ]);

    // active-day sets per user
    const activeDays = new Map<string, Set<string>>();
    for (const r of [...acts, ...evs]) {
      const s = activeDays.get(r.userId as string) ?? new Set<string>();
      s.add(dayKey(r.createdAt));
      activeDays.set(r.userId as string, s);
    }
    const activeBetween = (from: Date, to: Date) => {
      let n = 0;
      for (const set of activeDays.values()) {
        for (let t = from.getTime(); t <= to.getTime(); t += 86400000) if (set.has(dayKey(new Date(t)))) { n++; break; }
      }
      return n;
    };
    const dau = activeBetween(today, today);
    const wau = activeBetween(new Date(today.getTime() - 6 * 86400000), today);

    // signups per day
    const signupsPerDay = new Map<string, number>();
    for (let i = 0; i < days; i++) signupsPerDay.set(dayKey(new Date(since.getTime() + i * 86400000)), 0);
    const signupsInRange = newUsers.filter((u) => u.createdAt >= since);
    for (const u of signupsInRange) signupsPerDay.set(dayKey(u.createdAt), (signupsPerDay.get(dayKey(u.createdAt)) ?? 0) + 1);

    // retention cohorts
    const cohorts = new Map<string, { size: number; d1: number; d7: number; d1Eligible: boolean; d7Eligible: boolean }>();
    for (const u of signupsInRange) {
      const sd = sod(u.createdAt);
      const k = dayKey(sd);
      const c = cohorts.get(k) ?? { size: 0, d1: 0, d7: 0, d1Eligible: today.getTime() - sd.getTime() >= 86400000, d7Eligible: today.getTime() - sd.getTime() >= 7 * 86400000 };
      c.size++;
      const set = activeDays.get(u.id);
      if (set?.has(dayKey(new Date(sd.getTime() + 86400000 + 3600000)))) c.d1++;
      if (set?.has(dayKey(new Date(sd.getTime() + 7 * 86400000 + 3600000)))) c.d7++;
      cohorts.set(k, c);
    }
    const sumC = (f: (c: { size: number; d1: number; d7: number }) => number, elig: 'd1Eligible' | 'd7Eligible') => {
      let num = 0, den = 0;
      for (const c of cohorts.values()) if (c[elig]) { num += f(c); den += c.size; }
      return den ? round(num / den, 3) : null;
    };

    // funnel
    const started = new Set(evFunnel.filter((e) => e.name === 'lesson_start').map((e) => e.userId));
    const completed = new Set(evFunnel.filter((e) => e.name === 'lesson_complete').map((e) => e.userId));
    const startedPairs = new Set(evFunnel.filter((e) => e.name === 'lesson_start').map((e) => `${e.userId}:${(e.props as any)?.lessonId}`));
    const completedPairs = new Set(evFunnel.filter((e) => e.name === 'lesson_complete').map((e) => `${e.userId}:${(e.props as any)?.lessonId}`));
    const pairsDone = [...startedPairs].filter((p) => completedPairs.has(p)).length;

    const tutorUsers = new Set(tutorActs.map((a) => a.userId));
    const tutorSec = tutorActs.reduce((s, a) => s + a.seconds, 0);
    const activeInRange = activeBetween(since, today);
    const [proEffective, proPermanent] = planCounts;

    return {
      generatedAt: now.toISOString(), rangeDays: days,
      signups: { total: totalUsers, inRange: signupsInRange.length, perDay: [...signupsPerDay].map(([date, count]) => ({ date, count })) },
      activeUsers: { dau, wau, activeInRange },
      retention: {
        d1: sumC((c) => c.d1, 'd1Eligible'), d7: sumC((c) => c.d7, 'd7Eligible'),
        cohorts: [...cohorts].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([date, c]) => ({
          date, size: c.size, d1: c.d1Eligible ? round(c.d1 / c.size, 3) : null, d7: c.d7Eligible ? round(c.d7 / c.size, 3) : null,
        })),
      },
      funnel: {
        lessonStartUsers: started.size, lessonCompleteUsers: completed.size,
        startToCompleteRate: started.size ? round([...started].filter((u) => completed.has(u)).length / started.size, 3) : null,
        lessonStartPairs: startedPairs.size, lessonCompletePairs: pairsDone,
        lessonsCompletedInRange: lessonsCompleted,
      },
      tutor: {
        usersWithTutor: tutorUsers.size, totalMinutes: Math.round(tutorSec / 60),
        avgMinutesPerTutorUser: tutorUsers.size ? round(tutorSec / 60 / tutorUsers.size, 1) : 0,
        avgMinutesPerActiveUser: activeInRange ? round(tutorSec / 60 / activeInRange, 1) : 0,
      },
      plans: { free: totalUsers - proEffective, pro: proEffective, proPermanent },
      roles: Object.fromEntries(roleRows.map((r) => [r.role, r._count._all])),
    };
  }
}
