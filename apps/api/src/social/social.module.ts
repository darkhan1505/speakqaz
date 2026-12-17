import { Global, Module } from '@nestjs/common';
import { FriendsService } from './friends.service.js';
import { LeaguesService } from './leagues.service.js';
import { ReferralsService } from './referrals.service.js';
import { SocialController } from './social.controller.js';

@Global()
@Module({
  controllers: [SocialController],
  providers: [LeaguesService, FriendsService, ReferralsService],
  exports: [LeaguesService, ReferralsService],
})
export class SocialModule {}
