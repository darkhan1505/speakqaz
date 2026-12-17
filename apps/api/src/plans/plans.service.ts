import { Inject, Injectable } from '@nestjs/common';
import { extendPro } from '../common/plan.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PAYMENT_PROVIDER, type PaymentProvider } from './payment.provider.js';

@Injectable()
export class PlansService {
  constructor(private readonly prisma: PrismaService, @Inject(PAYMENT_PROVIDER) readonly payments: PaymentProvider) {}

  /** Adds `days` of Pro on top of any remaining Pro time. */
  async grantPro(userId: string, days: number) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { plan: true, proUntil: true } });
    const proUntil = extendPro(u, days);
    return this.prisma.user.update({ where: { id: userId }, data: { plan: 'pro', proUntil }, select: { id: true, plan: true, proUntil: true } });
  }
}
