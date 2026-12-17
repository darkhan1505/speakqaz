import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module.js';
import { ClassesModule } from './classes/classes.module.js';
import { EventsModule } from './events/events.module.js';
import { PlansModule } from './plans/plans.module.js';
import { SocialModule } from './social/social.module.js';
import { AiModule } from './ai/ai.module.js';
import { AppController } from './app.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { LessonsModule } from './lessons/lessons.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProgressModule } from './progress/progress.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { TestModule } from './test/test.module.js';
import { TutorModule } from './tutor/tutor.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: Number(process.env.THROTTLE_DEFAULT_PER_MIN) || 120 }]),
    PrismaModule, EventsModule, PlansModule, SocialModule, ClassesModule, AdminModule, AiModule, AuthModule, UsersModule, LessonsModule, ProgressModule, TestModule, TutorModule, ReportsModule],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
