import { Injectable } from '@nestjs/common';
import { EventsService } from '../events/events.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { levelFromTestScore } from '../common/levels.js';
import { minUnlockedOrder } from '../lessons/lessons.service.js';

@Injectable()
export class TestService {
  constructor(private readonly prisma: PrismaService, private readonly events: EventsService) {}

  async questions() {
    const qs = await this.prisma.testQuestion.findMany({ orderBy: { id: 'asc' } });
    return qs.map((q) => ({ id: q.id, prompt: q.prompt, options: q.options as string[] }));
  }

  async submit(userId: string, answers: { questionId: number; answer: string | number }[]) {
    const qs = await this.prisma.testQuestion.findMany();
    const byId = new Map(qs.map((q) => [q.id, q]));
    let score = 0;
    const seen = new Set<number>();
    for (const a of answers) {
      const q = byId.get(a.questionId);
      if (!q || seen.has(q.id)) continue;
      seen.add(q.id);
      const options = q.options as string[];
      const idx = typeof a.answer === 'number' ? a.answer : options.indexOf(a.answer);
      if (idx === q.answer) score++;
    }
    const level = levelFromTestScore(score);
    await this.prisma.user.update({ where: { id: userId }, data: { level } });

    void this.events.emit('placement_complete', userId, { level, score });
    const order = await minUnlockedOrder(this.prisma, level);
    const lessons = await this.prisma.lesson.findMany({ orderBy: { order: 'asc' } });
    const done = new Set(
      (await this.prisma.lessonProgress.findMany({ where: { userId }, select: { lessonId: true } })).map((p) => p.lessonId),
    );
    const rec =
      lessons.find((l) => l.order >= order && !done.has(l.id)) ??
      lessons.find((l) => !done.has(l.id)) ??
      lessons[lessons.length - 1];
    return { level, score, recommendedLessonId: rec?.id ?? null };
  }
}
