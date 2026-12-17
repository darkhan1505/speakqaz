import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AiService } from './ai/ai.service.js';

@ApiTags('health')
@Controller()
export class AppController {
  constructor(private readonly ai: AiService) {}

  @Get('health')
  health() {
    return { status: 'ok', ai: this.ai.providerName, model: this.ai.provider.model };
  }
}
