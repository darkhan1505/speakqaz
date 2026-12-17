import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { weekStart } from '../common/time.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { weeklyStats } from './weekly.js';

export const TIERS = ['Bronze', 'Silver', 'Gold', 'Sapphire', 'Ruby', 'Diamond'] as const;
const BUCKET_SIZE = 30;

@Injectable()
export class LeaguesService {
  private readonly log = new Logger('Leagues');
  constructor(private readonly prisma: PrismaService) {}

  private zones(size: number, tier: number) {
    const n = Math.min(5, Math.floor(size / 3));
    return { promote: tier < TIERS.length - 1 ? n : 0, demote: tier > 0 ? n : 0 };
  }

  private async standings(bucketId: string, ws: Date) {
    const members = await this.prisma.leagueMember.findMany({
      where: { bucketId }, include: { user: { select: { id: true, name: true, streak: true } } },
    });
    const stats = await weeklyStats(this.prisma, members.map((m) => m.userId), ws);
    return members
      .map((m) => ({ userId: m.userId, name: m.user.name, streak: m.user.streak, weeklyXp: stats(m.userId).xp }))
      .sort((a, b) => b.weeklyXp - a.weeklyXp || a.name.localeCompare(b.name))
      .map((m, i) => ({ rank: i + 1, ...m }));
  }

  async current(userId: string) {
    const ws = weekStart();
    let member = await this.prisma.leagueMember.findUnique({
      where: { userId_weekStart: { userId, weekStart: ws } }, include: { bucket: true },
    });
    if (!member) {
      const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { leagueTier: true } });
      const buckets = await this.prisma.leagueBucket.findMany({
        where: { weekStart: ws, tier: user.leagueTier }, include: { _count: { select: { members: true } } }, orderBy: { createdAt: 'asc' },
      });
      const bucket =
        buckets.find((b) => b._count.members < BUCKET_SIZE) ??
        (await this.prisma.leagueBucket.create({ data: { tier: user.leagueTier, weekStart: ws } }));
      member = await this.prisma.leagueMember.create({ data: { bucketId: bucket.id, userId, weekStart: ws }, include: { bucket: true } });
    }
    const rows = await this.standings(member.bucketId, ws);
    const tier = member.bucket.tier;
    const z = this.zones(rows.length, tier);
    const endsAt = new Date(ws);
    endsAt.setDate(endsAt.getDate() + 7);
    return {
      tier, tierName: TIERS[tier], weekStart: ws.toISOString(), endsAt: endsAt.toISOString(), size: rows.length,
      promoteCount: z.promote, demoteCount: z.demote,
      standings: rows.map((r) => ({
        ...r, me: r.userId === userId,
        zone: z.promote && r.rank <= z.promote && r.weeklyXp > 0 ? 'promote' : z.demote && r.rank > rows.length - z.demote ? 'demote' : 'stay',
      })),
    };
  }

  /** Apply promotions/demotions for all buckets of the week starting `ws`. Idempotent per bucket. */
  async closeWeek(ws: Date) {
    const buckets = await this.prisma.leagueBucket.findMany({ where: { weekStart: ws, closedAt: null } });
    let promoted = 0, demoted = 0;
    for (const b of buckets) {
      const rows = await this.standings(b.id, ws);
      const z = this.zones(rows.length, b.tier);
      const up = rows.filter((r) => z.promote && r.rank <= z.promote && r.weeklyXp > 0).map((r) => r.userId);
      const down = rows.filter((r) => z.demote && r.rank > rows.length - z.demote && !up.includes(r.userId)).map((r) => r.userId);
      await this.prisma.$transaction([
        this.prisma.user.updateMany({ where: { id: { in: up } }, data: { leagueTier: b.tier + 1 } }),
        this.prisma.user.updateMany({ where: { id: { in: down } }, data: { leagueTier: b.tier - 1 } }),
        this.prisma.leagueBucket.update({ where: { id: b.id }, data: { closedAt: new Date() } }),
      ]);
      promoted += up.length;
      demoted += down.length;
    }
    return { buckets: buckets.length, promoted, demoted };
  }

  /** Sunday 23:55 server time: close the running week. */
  @Cron('55 23 * * 0')
  async weeklyClose() {
    const r = await this.closeWeek(weekStart());
    this.log.log(`League week closed: ${JSON.stringify(r)}`);
  }
}
