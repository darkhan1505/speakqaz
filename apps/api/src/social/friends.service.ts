import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { weekStart } from '../common/time.js';
import { EventsService } from '../events/events.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { weeklyStats } from './weekly.js';

@Injectable()
export class FriendsService {
  constructor(private readonly prisma: PrismaService, private readonly events: EventsService) {}

  async request(userId: string, by: { email?: string; code?: string }) {
    const email = by.email?.trim().toLowerCase();
    const code = by.code?.trim().toUpperCase();
    if (!email && !code) throw new BadRequestException('Provide email or code');
    const target = await this.prisma.user.findFirst({ where: email ? { email } : { referralCode: code }, select: { id: true, name: true } });
    if (!target) throw new NotFoundException('User not found');
    if (target.id === userId) throw new BadRequestException('You cannot add yourself');
    const existing = await this.prisma.friendship.findFirst({
      where: { OR: [{ requesterId: userId, addresseeId: target.id }, { requesterId: target.id, addresseeId: userId }] },
    });
    if (existing) {
      if (existing.status === 'accepted') throw new ConflictException('Already friends');
      if (existing.requesterId === target.id) {
        // They already asked us: treat as accept.
        await this.prisma.friendship.update({ where: { id: existing.id }, data: { status: 'accepted' } });
        return { id: existing.id, status: 'accepted', name: target.name };
      }
      throw new ConflictException('Request already sent');
    }
    const f = await this.prisma.friendship.create({ data: { requesterId: userId, addresseeId: target.id } });
    void this.events.emit('friend_request', userId);
    return { id: f.id, status: 'pending', name: target.name };
  }

  async accept(userId: string, id: string) {
    const f = await this.prisma.friendship.findUnique({ where: { id } });
    if (!f || f.addresseeId !== userId) throw new NotFoundException('Request not found');
    await this.prisma.friendship.update({ where: { id }, data: { status: 'accepted' } });
    void this.events.emit('friend_accept', userId);
    return { id, status: 'accepted' };
  }

  async remove(userId: string, id: string) {
    const f = await this.prisma.friendship.findUnique({ where: { id } });
    if (!f || (f.addresseeId !== userId && f.requesterId !== userId)) throw new NotFoundException('Friendship not found');
    await this.prisma.friendship.delete({ where: { id } });
    return { ok: true };
  }

  private async friendRows(userId: string) {
    return this.prisma.friendship.findMany({
      where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
      include: {
        requester: { select: { id: true, name: true, streak: true, level: true } },
        addressee: { select: { id: true, name: true, streak: true, level: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async list(userId: string) {
    const rows = await this.friendRows(userId);
    const other = (r: (typeof rows)[number]) => (r.requesterId === userId ? r.addressee : r.requester);
    const accepted = rows.filter((r) => r.status === 'accepted');
    const stats = await weeklyStats(this.prisma, accepted.map((r) => other(r).id), weekStart());
    return {
      friends: accepted.map((r) => ({
        friendshipId: r.id, id: other(r).id, name: other(r).name, level: other(r).level,
        streak: other(r).streak, weeklyXp: stats(other(r).id).xp,
      })).sort((a, b) => b.weeklyXp - a.weeklyXp),
      incoming: rows.filter((r) => r.status === 'pending' && r.addresseeId === userId).map((r) => ({ id: r.id, name: r.requester.name })),
      outgoing: rows.filter((r) => r.status === 'pending' && r.requesterId === userId).map((r) => ({ id: r.id, name: r.addressee.name })),
    };
  }

  async leaderboard(userId: string) {
    const [me, { friends }] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, name: true, streak: true, level: true } }),
      this.list(userId),
    ]);
    const stats = await weeklyStats(this.prisma, [userId], weekStart());
    const all = [
      { id: me.id, name: me.name, level: me.level, streak: me.streak, weeklyXp: stats(userId).xp, me: true },
      ...friends.map((f) => ({ id: f.id, name: f.name, level: f.level, streak: f.streak, weeklyXp: f.weeklyXp, me: false })),
    ].sort((a, b) => b.weeklyXp - a.weeklyXp || a.name.localeCompare(b.name));
    return { weekStart: weekStart().toISOString(), standings: all.map((x, i) => ({ rank: i + 1, ...x })) };
  }
}
