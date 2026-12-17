import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { isPro } from '../common/plan.js';
import { nextMidnight, todayStart } from '../common/time.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class QuotaService {
  constructor(private readonly prisma: PrismaService) {}

  limitFor(plan: 'free' | 'pro'): number {
    return plan === 'pro' ? Number(process.env.PRO_TUTOR_MSGS_PER_DAY) || 200 : Number(process.env.FREE_TUTOR_MSGS_PER_DAY) || 15;
  }

  async status(userId: string) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { plan: true, proUntil: true } });
    const plan = isPro(u) ? 'pro' : 'free';
    const used = await this.prisma.tutorMessage.count({
      where: { role: 'user', createdAt: { gte: todayStart() }, session: { userId } },
    });
    return { used, limit: this.limitFor(plan), resetAt: nextMidnight().toISOString(), plan } as const;
  }

  /** Throws HTTP 429 {code:'QUOTA', resetAt, limit} when the daily tutor quota is used up. */
  async assertAvailable(userId: string) {
    const s = await this.status(userId);
    if (s.used >= s.limit) {
      throw new HttpException(
        { code: 'QUOTA', message: 'Daily tutor message limit reached', resetAt: s.resetAt, limit: s.limit, plan: s.plan },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return s;
  }
}
