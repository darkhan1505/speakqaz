import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { startOfDay } from '../common/levels.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Per-day aggregation for the last `n` days (oldest first, today last). */
export function bucketByDay(
  rows: { createdAt: Date; seconds: number; xp: number }[],
  n: number,
): { day: string; minutes: number; xp: number }[] {
  const today = startOfDay(new Date());
  const out: { day: string; minutes: number; xp: number; sec: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    out.push({ day: DAYS[d.getDay()], minutes: 0, xp: 0, sec: 0 });
  }
  for (const r of rows) {
    const idx = n - 1 - Math.round((today.getTime() - startOfDay(r.createdAt).getTime()) / 86400000);
    if (idx >= 0 && idx < n) {
      out[idx].sec += r.seconds;
      out[idx].xp += r.xp;
    }
  }
  return out.map((o) => ({ day: o.day, minutes: Math.round(o.sec / 60), xp: o.xp }));
}

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string) {
    const since = startOfDay(new Date());
    since.setDate(since.getDate() - 6);
    const [user, done, total, acts, recent, sessions] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      this.prisma.lessonProgress.count({ where: { userId } }),
      this.prisma.lesson.count(),
      this.prisma.activity.findMany({ where: { userId, createdAt: { gte: since } } }),
      this.prisma.lessonProgress.findMany({
        where: { userId }, orderBy: { completedAt: 'desc' }, take: 8, include: { lesson: { select: { topic: true } } },
      }),
      this.prisma.tutorSession.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 8 }),
    ]);
    const topics: string[] = [];
    for (const t of [...recent.map((r) => r.lesson.topic), ...sessions.map((s) => s.topic)]) {
      if (!topics.includes(t)) topics.push(t);
    }
    return {
      level: user.level, xp: user.xp, streak: user.streak,
      lessonsCompleted: done, lessonsTotal: total,
      weekly: bucketByDay(acts, 7),
      recentTopics: topics.slice(0, 6),
    };
  }
}
