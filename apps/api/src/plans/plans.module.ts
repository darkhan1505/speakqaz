import { Global, Module } from '@nestjs/common';
import { PAYMENT_PROVIDER, StubPaymentProvider } from './payment.provider.js';
import { PlansController } from './plans.controller.js';
import { PlansService } from './plans.service.js';

@Global()
@Module({
  controllers: [PlansController],
  providers: [PlansService, { provide: PAYMENT_PROVIDER, useClass: StubPaymentProvider }],
  exports: [PlansService],
})
export class PlansModule {}
