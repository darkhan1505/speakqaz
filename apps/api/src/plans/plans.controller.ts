import { Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AuthUser, CurrentUser } from '../common/current-user.js';
import { PlansService } from './plans.service.js';

@ApiTags('plans')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('plans')
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  @Get()
  list() {
    return {
      plans: [
        { id: 'free', tutorMsgsPerDay: Number(process.env.FREE_TUTOR_MSGS_PER_DAY) || 15 },
        { id: 'pro', tutorMsgsPerDay: Number(process.env.PRO_TUTOR_MSGS_PER_DAY) || 200, priceKzt: null },
      ],
      paymentProvider: this.plans.payments.name,
    };
  }

  /** Stub: payments are not integrated yet (status 'unavailable'). */
  @Post('checkout')
  @HttpCode(200)
  checkout(@CurrentUser() u: AuthUser) {
    return this.plans.payments.createCheckout(u.id, 'pro', 1);
  }
}
