import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AuthUser, CurrentUser } from '../common/current-user.js';
import { QuotaService } from '../ai/quota.service.js';
import { UsersService } from './users.service.js';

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
}
