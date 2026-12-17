import { Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AuthUser, CurrentUser } from '../common/current-user.js';
import { LessonsService } from './lessons.service.js';

export class CompleteDto {
  @IsInt() @Min(0) @Max(100) score: number;
}

export class ProgressDto {
  @IsInt() @Min(0) @Max(200) stepIndex: number;
  @IsOptional() answers?: unknown;
}

@ApiTags('lessons')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessons: LessonsService) {}

  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.lessons.list(u.id);
  }

  @Get(':id')
  get(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.lessons.get(id, u.id);
  }

  @Put(':id/progress')
  progress(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: ProgressDto) {
    return this.lessons.saveProgress(u.id, id, dto.stepIndex, dto.answers);
  }

  @Post(':id/complete')
  complete(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: CompleteDto) {
    return this.lessons.complete(u.id, id, dto.score);
  }
}
