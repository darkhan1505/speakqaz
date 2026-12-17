import { Global, Module } from '@nestjs/common';
import { AiService } from './ai.service.js';
import { QuotaService } from './quota.service.js';

@Global()
@Module({ providers: [AiService, QuotaService], exports: [AiService, QuotaService] })
export class AiModule {}
