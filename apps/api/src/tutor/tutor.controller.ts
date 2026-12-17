import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AuthUser, CurrentUser } from '../common/current-user.js';
import { Topic, TOPICS } from './tutor.mock.js';
import { TutorService } from './tutor.service.js';

export class CreateSessionDto {
  @IsIn(TOPICS as unknown as string[]) topic: string;
}
export class MessageDto {
  @IsString() @MinLength(1) @MaxLength(500) text: string;
  /** voice = output of the (English) speech recognizer, keyboard = typed */
  @IsOptional() @IsIn(['voice', 'keyboard']) source?: 'voice' | 'keyboard';
  /** language the speech recognizer was set to */
  @IsOptional() @IsIn(['en', 'kk']) lang?: 'en' | 'kk';
  /** other recognition hypotheses (maxAlternatives) */
  @IsOptional() @IsArray() @ArrayMaxSize(3) @IsString({ each: true }) @MaxLength(500, { each: true }) alternatives?: string[];
}
export class PronunciationDto {
  @IsString() @MinLength(1) @MaxLength(300) target: string;
  @IsString() @MaxLength(300) transcript: string;
}

@ApiTags('tutor')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Throttle({ default: { limit: Number(process.env.THROTTLE_TUTOR_PER_MIN) || 30, ttl: 60000 } })
@Controller('tutor')
export class TutorController {
  constructor(private readonly tutor: TutorService) {}

  @Post('sessions')
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateSessionDto) {
    return this.tutor.createSession(u.id, dto.topic as Topic);
  }

  @Get('sessions')
  list(@CurrentUser() u: AuthUser) {
    return this.tutor.listSessions(u.id);
  }

  @Get('sessions/:id')
  get(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.tutor.getSession(u.id, id);
  }

  @Post('sessions/:id/messages')
  message(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: MessageDto) {
    return this.tutor.message(u.id, id, dto.text, { source: dto.source, alternatives: dto.alternatives, lang: dto.lang });
  }

  @Post('pronunciation')
  @HttpCode(200)
  pronunciation(@CurrentUser() u: AuthUser, @Body() dto: PronunciationDto) {
    return this.tutor.pronunciation(u.id, dto.target, dto.transcript);
  }
}
