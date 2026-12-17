import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { randomCode } from '../common/time.js';
import { EventsService } from '../events/events.service.js';
import { PlansService } from '../plans/plans.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const REFERRAL_DAYS = () => Number(process.env.REFERRAL_PRO_DAYS) || 7;

@Injectable()
export class ReferralsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly plans: PlansService,
    private readonly events: EventsService,
  ) {}

  async uniqueCode(): Promise<string> {
    for (;;) {
      const code = randomCode(8);
      if (!(await this.prisma.user.findUnique({ where: { referralCode: code }, select: { id: true } }))) return code;
    }
  }

  async ensureCode(userId: string): Promise<string> {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { referralCode: true } });
    if (u.referralCode) return u.referralCode;
    const code = await this.uniqueCode();
    await this.prisma.user.update({ where: { id: userId }, data: { referralCode: code } });
    return code;
  }

  async redeem(inviteeId: string, rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    const referrer = await this.prisma.user.findUnique({ where: { referralCode: code }, select: { id: true } });
    if (!referrer) throw new NotFoundException('Referral code not found');
    if (referrer.id === inviteeId) throw new BadRequestException('You cannot use your own code');
    if (await this.prisma.referral.findUnique({ where: { inviteeId } })) throw new ConflictException('Referral already redeemed');
    try {
      await this.prisma.referral.create({ data: { referrerId: referrer.id, inviteeId } });
    } catch {
      throw new ConflictException('Referral already redeemed');
    }
    const days = REFERRAL_DAYS();
    const [mine] = await Promise.all([this.plans.grantPro(inviteeId, days), this.plans.grantPro(referrer.id, days)]);
    void this.events.emit('referral_redeem', inviteeId, { referrerId: referrer.id, days });
    return { ok: true, proDays: days, plan: mine.plan, proUntil: mine.proUntil };
  }

  async stats(userId: string) {
    const [code, made, got] = await Promise.all([
      this.ensureCode(userId),
      this.prisma.referral.findMany({ where: { referrerId: userId }, orderBy: { createdAt: 'desc' }, include: { invitee: { select: { name: true } } } }),
      this.prisma.referral.findUnique({ where: { inviteeId: userId } }),
    ]);
    const days = REFERRAL_DAYS();
    return {
      code, proDaysPerReferral: days, invited: made.length,
      proDaysEarned: made.length * days + (got ? days : 0),
      redeemed: !!got,
      referrals: made.map((r) => ({ name: r.invitee.name, joinedAt: r.createdAt.toISOString() })),
    };
  }
}
