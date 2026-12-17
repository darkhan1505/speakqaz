import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AuthUser, CurrentUser } from '../common/current-user.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EventsService } from '../events/events.service.js';
import { FriendsService } from './friends.service.js';
import { LeaguesService } from './leagues.service.js';
import { ReferralsService } from './referrals.service.js';

export class FriendRequestDto {
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() @MaxLength(32) code?: string;
}
export class RedeemDto {
  @IsString() @MaxLength(32) code: string;
}
export class GoalDto {
  @IsInt() @Min(5) @Max(600) weeklyGoalMin: number;
}

@ApiBearerAuth()
@UseGuards(JwtGuard)
@Controller()
export class SocialController {
  constructor(
    private readonly leagues: LeaguesService,
    private readonly friends: FriendsService,
    private readonly referrals: ReferralsService,
    private readonly prisma: PrismaService,
    private readonly events: EventsService,
  ) {}

  @ApiTags('leagues') @Get('leagues/current')
  league(@CurrentUser() u: AuthUser) { return this.leagues.current(u.id); }

  @ApiTags('friends') @Get('friends')
  listFriends(@CurrentUser() u: AuthUser) { return this.friends.list(u.id); }

  @ApiTags('friends') @Post('friends/request') @HttpCode(200)
  request(@CurrentUser() u: AuthUser, @Body() dto: FriendRequestDto) { return this.friends.request(u.id, dto); }

  @ApiTags('friends') @Post('friends/:id/accept') @HttpCode(200)
  accept(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.friends.accept(u.id, id); }

  @ApiTags('friends') @Delete('friends/:id')
  remove(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.friends.remove(u.id, id); }

  @ApiTags('friends') @Get('leaderboard/friends')
  leaderboard(@CurrentUser() u: AuthUser) { return this.friends.leaderboard(u.id); }

  @ApiTags('referrals') @Post('referrals/redeem') @HttpCode(200)
  redeem(@CurrentUser() u: AuthUser, @Body() dto: RedeemDto) { return this.referrals.redeem(u.id, dto.code); }

  @ApiTags('referrals') @Get('referrals/me')
  referralStats(@CurrentUser() u: AuthUser) { return this.referrals.stats(u.id); }

  @ApiTags('users') @Put('me/goal')
  async goal(@CurrentUser() u: AuthUser, @Body() dto: GoalDto) {
    await this.prisma.user.update({ where: { id: u.id }, data: { weeklyGoalMin: dto.weeklyGoalMin } });
    void this.events.emit('goal_set', u.id, { weeklyGoalMin: dto.weeklyGoalMin });
    return { weeklyGoalMin: dto.weeklyGoalMin };
  }
}
