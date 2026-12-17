import { BadRequestException, Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsIn, IsObject, IsOptional, IsString } from 'class-validator';
import { EVENT_NAMES, EventName, EventsService } from './events.service.js';

export class EventDto {
  @IsString() @IsIn(EVENT_NAMES as unknown as string[]) name: string;
  @IsOptional() @IsObject() props?: Record<string, unknown>;
}

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService, private readonly jwt: JwtService) {}

  /** Auth optional: a valid bearer token attaches the user, otherwise the event is anonymous. */
  @Post()
  @HttpCode(202)
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  async track(@Body() dto: EventDto, @Req() req: { headers: Record<string, string | undefined> }) {
    if (dto.props && JSON.stringify(dto.props).length > 2000) throw new BadRequestException('props too large');
    let userId: string | undefined;
    const h = req.headers['authorization'];
    if (h?.startsWith('Bearer ')) {
      try {
        userId = (await this.jwt.verifyAsync<{ sub: string }>(h.slice(7))).sub;
      } catch {
        /* anonymous */
      }
    }
    await this.events.emit(dto.name as EventName, userId, dto.props);
    return { ok: true };
  }
}
