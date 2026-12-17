import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AuthUser, CurrentUser } from '../common/current-user.js';
import { QuotaService } from '../ai/quota.service.js';
import { UsersService } from './users.service.js';

export class UpdateMeDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString() @MinLength(1) @MaxLength(60) name: string;
}

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersService, private readonly quota: QuotaService) {}

  @Get('quota')
  quotaStatus(@CurrentUser() user: AuthUser) {
    return this.quota.status(user.id);
  }

  @Get()
  me(@CurrentUser() user: AuthUser) {
    return this.users.me(user.id);
  }

  @Patch()
  update(@CurrentUser() user: AuthUser, @Body() dto: UpdateMeDto) {
    return this.users.updateName(user.id, dto.name);
  }
}
