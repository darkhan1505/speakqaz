import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsDefined, IsInt, ValidateNested } from 'class-validator';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AuthUser, CurrentUser } from '../common/current-user.js';
import { TestService } from './test.service.js';

export class AnswerDto {
  @IsInt() questionId: number;
  /** Option text or option index. */
  @IsDefined() answer: string | number;
}

export class SubmitDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => AnswerDto) answers: AnswerDto[];
}

@ApiTags('test')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('test')
export class TestController {
  constructor(private readonly test: TestService) {}

  @Get('questions')
  questions() {
    return this.test.questions();
  }

  @Post('submit')
  @HttpCode(200)
  submit(@CurrentUser() u: AuthUser, @Body() dto: SubmitDto) {
    return this.test.submit(u.id, dto.answers);
  }
}
