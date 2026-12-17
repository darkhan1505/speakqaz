import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventsService } from '../events/events.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { levelFromXp, maxLevel, dayDiff } from '../common/levels.js';

/** First lesson order that is open to a user of each level (placement skips ahead). */
export async function minUnlockedOrder(prisma: PrismaService, level: string): Promise<number> {
  if (level === 'A1') return 1;
  const first = await prisma.lesson.findFirst({
    where: { level },
    orderBy: { order: 'asc' },
    select: { order: true },
  });
  if (first) return first.order;
  return level === 'A2' ? 1 : (await prisma.lesson.count());
}

@Injectable()
export class LessonsService {
  constructor(private readonly prisma: PrismaService, private readonly events: EventsService) {}

  async unlockedUpTo(userId: string, level: string): Promise<{ upTo: number; completed: Set<string> }> {
    const [done, minOrder] = await Promise.all([
      this.prisma.lessonProgress.findMany({ where: { userId }, include: { lesson: { select: { order: true } } } }),
      minUnlockedOrder(this.prisma, level),
    ]);
    const maxCompleted = done.reduce((m, p) => Math.max(m, p.lesson.order), 0);
    return { upTo: Math.max(maxCompleted + 1, minOrder), completed: new Set(done.map((d) => d.lessonId)) };
  }

  async list(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const [lessons, { upTo, completed }] = await Promise.all([
      this.prisma.lesson.findMany({ orderBy: { order: 'asc' } }),
      this.unlockedUpTo(userId, user.level),
    ]);
    return lessons.map((l) => ({
      id: l.id, title: l.title, titleKk: l.titleKk, topic: l.topic, level: l.level,
      order: l.order, durationMin: l.durationMin,
      locked: l.order > upTo && !completed.has(l.id),
      completed: completed.has(l.id),
    }));
  }

  async saveProgress(userId: string, lessonId: string, stepIndex: number, answers?: unknown) {
    const lesson = await this.prisma.lesson.findUnique({ where: { id: lessonId }, select: { id: true } });
    if (!lesson) throw new NotFoundException('Lesson not found');
    const r = await this.prisma.lessonResume.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      create: { userId, lessonId, stepIndex, answers: (answers ?? undefined) as object | undefined },
      update: { stepIndex, ...(answers !== undefined ? { answers: answers as object } : {}) },
    });
    return { stepIndex: r.stepIndex, answers: r.answers ?? null, updatedAt: r.updatedAt.toISOString() };
  }

  async get(id: string, userId?: string) {
    const l = await this.prisma.lesson.findUnique({ where: { id } });
    if (!l) throw new NotFoundException('Lesson not found');
    if (userId) {
      const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { level: true, role: true } });
      if (user.role === 'student') {
        const { upTo, completed } = await this.unlockedUpTo(userId, user.level);
        if (l.order > upTo && !completed.has(id)) throw new ForbiddenException('Lesson is locked');
      }
    }
    let resume: { stepIndex: number; answers: unknown; updatedAt: string } | null = null;
    if (userId) {
      const r = await this.prisma.lessonResume.findUnique({ where: { userId_lessonId: { userId, lessonId: id } } });
      if (r) resume = { stepIndex: r.stepIndex, answers: r.answers ?? null, updatedAt: r.updatedAt.toISOString() };
      void this.events.emit('lesson_start', userId, { lessonId: id, resumed: !!r });
    }
    return {
      id: l.id, title: l.title, titleKk: l.titleKk, topic: l.topic, level: l.level,
      ...(l.videoUrl ? { videoUrl: l.videoUrl } : {}),
      vocabulary: l.vocabulary, exercises: l.exercises,
      resume,
    };
  }

  async complete(userId: string, lessonId: string, score: number) {
    const lesson = await this.prisma.lesson.findUnique({ where: { id: lessonId } });
    if (!lesson) throw new NotFoundException('Lesson not found');
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const { upTo, completed } = await this.unlockedUpTo(userId, user.level);
    if (lesson.order > upTo && !completed.has(lessonId)) {
      throw new BadRequestException('Lesson is locked');
    }

    // XP only for the first completion of a lesson; replays earn 0 XP.
    const xpGained = completed.has(lessonId) ? 0 : 10 + Math.round(score / 5);
    const now = new Date();
    let streak = user.streak;
    if (!user.lastActiveAt) streak = 1;
    else {
      const diff = dayDiff(now, user.lastActiveAt);
      if (diff === 1) streak += 1;
      else if (diff > 1) streak = 1;
      else if (streak === 0) streak = 1;
    }
    const xp = user.xp + xpGained;
    const oldLevel = user.level;
    const newLevel = maxLevel(oldLevel, levelFromXp(xp));

    await this.prisma.$transaction([
      this.prisma.lessonProgress.upsert({
        where: { userId_lessonId: { userId, lessonId } },
        create: { userId, lessonId, score },
        update: { score: Math.max(score, 0), completedAt: now }, // replay: keep progress row, no XP
      }),
      this.prisma.activity.create({
        data: { userId, kind: 'lesson', topic: lesson.topic, seconds: lesson.durationMin * 60, xp: xpGained },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { xp, streak, level: newLevel, lastActiveAt: now },
      }),
      this.prisma.lessonResume.deleteMany({ where: { userId, lessonId } }),
    ]);
    void this.events.emit('lesson_complete', userId, { lessonId, score });
    return { xpGained, xp, streak, ...(newLevel !== oldLevel ? { levelUp: newLevel } : {}) };
  }
}
