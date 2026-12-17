import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { EventsService } from '../events/events.service.js';
import { ReferralsService } from '../social/referrals.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto, RegisterDto } from './auth.dto.js';
import { hashPassword, verifyPassword } from './password.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
    private readonly referrals: ReferralsService,
    private readonly events: EventsService,
  ) {}

  private async issue(u: Parameters<UsersService['toPublic']>[0]) {
    const token = await this.jwt.signAsync({ sub: u.id, email: u.email });
    return { token, user: this.users.toPublic(u) };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException('Email already registered');
    }
    let user = await this.prisma.user.create({
      data: {
        name: dto.name, email, passwordHash: await hashPassword(dto.password), grade: dto.grade ?? 1,
        referralCode: await this.referrals.uniqueCode(),
      },
    });
    void this.events.emit('signup', user.id, { referral: !!dto.referralCode });
    let referral: { ok: boolean; proDays?: number; error?: string } | undefined;
    if (dto.referralCode) {
      try {
        const r = await this.referrals.redeem(user.id, dto.referralCode);
        referral = { ok: true, proDays: r.proDays };
        user = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      } catch (e) {
        referral = { ok: false, error: (e as Error).message }; // a bad code never blocks signup
      }
    }
    return { ...(await this.issue(user)), ...(referral ? { referral } : {}) };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    void this.events.emit('login', user.id);
    return this.issue(user);
  }
}
