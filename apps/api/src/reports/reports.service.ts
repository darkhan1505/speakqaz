import { Injectable } from '@nestjs/common';
import { AiService } from '../ai/ai.service.js';
import { isPro } from '../common/plan.js';
import { startOfDay } from '../common/levels.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  async weekly(userId: string) {
    const since = startOfDay(new Date());
    since.setDate(since.getDate() - 6);
    const [user, acts, sessions, mistakes] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      this.prisma.activity.findMany({ where: { userId, createdAt: { gte: since } } }),
      this.prisma.tutorSession.count({ where: { userId, createdAt: { gte: since } } }),
      this.prisma.mistake.findMany({ where: { userId, createdAt: { gte: since } }, orderBy: { createdAt: 'desc' } }),
    ]);
    const minutesSpoken = Math.round(
      acts.filter((a) => a.kind !== 'lesson').reduce((s, a) => s + a.seconds, 0) / 60,
    );
    const xp = acts.reduce((s, a) => s + a.xp, 0);
    const topics = [...new Set(acts.map((a) => a.topic).filter((t): t is string => !!t))];

    const groups = new Map<string, { pattern: string; explanationKk: string; n: number }>();
    for (const m of mistakes) {
      const g = groups.get(m.pattern);
      if (g) g.n++;
      else groups.set(m.pattern, { pattern: m.pattern, explanationKk: m.explanationKk, n: 1 });
    }
    const mistakesTop = [...groups.values()]
      .sort((a, b) => b.n - a.n)
      .slice(0, 3)
      .map(({ pattern, explanationKk }) => ({ pattern, explanationKk }));

    const facts = { name: user.name, minutesSpoken, sessions, topics, xp, streak: user.streak, level: user.level, mistakesTop };
    // Cheap path: template summary. Pro users get an LLM-written note (tiny prompt, small max_tokens).
    const llm = isPro(user)
      ? await this.ai.text(
          userId, 'report',
          'Write a short warm weekly progress note IN KAZAKH (2 sentences) for the learner. Mention minutes, streak, one thing to practise. No markdown.',
          JSON.stringify(facts), 200,
        )
      : null;
    if (!llm) await this.ai.logUsage({ userId, kind: 'report', provider: 'rules', model: 'rules', ruleHit: true });
    const summaryKk =
      llm ||
      `${user.name} осы аптада ${minutesSpoken} минут ағылшынша сөйледі, ${sessions} сөйлесу сабағына қатысты және ${xp} XP жинады. ` +
        `Қатарынан ${user.streak} күн оқып жатыр – бұл керемет! ` +
        (mistakesTop[0] ? `Келесі аптада мына тақырыпты қайталаңыздар: ${mistakesTop[0].pattern}.` : 'Осылай жалғастыра беріңіздер!');

    return { minutesSpoken, sessions, topics, mistakesTop, xp, streak: user.streak, summaryKk };
  }
}
