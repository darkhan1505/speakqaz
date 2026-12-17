import { Injectable } from '@nestjs/common';
import { isPro } from '../common/plan.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  grade: number;
  level: 'A1' | 'A2' | 'B1' | 'B2';
  xp: number;
  streak: number;
  lastActiveAt: string | null;
  role: 'student' | 'teacher' | 'admin';
  plan: 'free' | 'pro';
  proUntil: string | null;
  weeklyGoalMin: number;
  referralCode: string | null;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  toPublic(u: {
    id: string; name: string; email: string; grade: number; level: string;
    xp: number; streak: number; lastActiveAt: Date | null;
    role: string; plan: string; proUntil: Date | null; weeklyGoalMin: number; referralCode: string | null;
  }): PublicUser {
    return {
      id: u.id, name: u.name, email: u.email, grade: u.grade,
      level: u.level as PublicUser['level'], xp: u.xp, streak: u.streak,
      lastActiveAt: u.lastActiveAt ? u.lastActiveAt.toISOString() : null,
      role: u.role as PublicUser['role'], plan: isPro(u) ? 'pro' : 'free',
      proUntil: u.proUntil ? u.proUntil.toISOString() : null,
      weeklyGoalMin: u.weeklyGoalMin, referralCode: u.referralCode,
    };
  }

  async updateName(id: string, name: string): Promise<PublicUser> {
    const u = await this.prisma.user.update({ where: { id }, data: { name } });
    return this.toPublic(u);
  }

  async me(id: string): Promise<PublicUser> {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id } });
    return this.toPublic(u);
  }
}
