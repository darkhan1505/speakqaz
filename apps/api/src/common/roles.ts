import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service.js';

export type Role = 'student' | 'teacher' | 'admin';
export const Roles = (...roles: Role[]) => SetMetadata('roles', roles);

/** Use after JwtGuard. Looks the role up in the DB so grants take effect immediately. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.getAllAndOverride<Role[]>('roles', [ctx.getHandler(), ctx.getClass()]);
    if (!roles?.length) return true;
    const req = ctx.switchToHttp().getRequest();
    const u = await this.prisma.user.findUnique({ where: { id: req.user?.id }, select: { role: true } });
    if (!u || !roles.includes(u.role as Role)) throw new ForbiddenException('Insufficient role');
    req.user.role = u.role;
    return true;
  }
}
