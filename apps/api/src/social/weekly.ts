import { PrismaService } from '../prisma/prisma.service.js';

/** Weekly XP and minutes per user since `since`. */
export async function weeklyStats(prisma: PrismaService, userIds: string[], since: Date) {
  const rows = await prisma.activity.groupBy({
    by: ['userId'], where: { userId: { in: userIds }, createdAt: { gte: since } }, _sum: { xp: true, seconds: true },
  });
  const m = new Map<string, { xp: number; minutes: number }>();
  for (const r of rows) m.set(r.userId, { xp: r._sum.xp ?? 0, minutes: Math.round((r._sum.seconds ?? 0) / 60) });
  return (id: string) => m.get(id) ?? { xp: 0, minutes: 0 };
}
