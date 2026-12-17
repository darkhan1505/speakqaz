import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { JwtGuard } from '../auth/jwt.guard.js';
import { AuthUser, CurrentUser } from '../common/current-user.js';
import { Roles, RolesGuard } from '../common/roles.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ClassesService } from './classes.service.js';

export class CreateClassDto {
  @IsString() @MinLength(1) @MaxLength(80) name: string;
}
export class JoinClassDto {
  @IsString() @MinLength(3) @MaxLength(16) code: string;
}

@ApiTags('classes')
@ApiBearerAuth()
@UseGuards(JwtGuard, RolesGuard)
@Controller('classes')
export class ClassesController {
  constructor(private readonly classes: ClassesService, private readonly prisma: PrismaService) {}

  private async role(u: AuthUser): Promise<string> {
    return (await this.prisma.user.findUniqueOrThrow({ where: { id: u.id }, select: { role: true } })).role;
  }

  @Post() @Roles('teacher', 'admin')
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateClassDto) {
    return this.classes.create(u.id, dto.name);
  }

  /** Any signed-in user can join with a code. */
  @Post('join') @HttpCode(200)
  join(@CurrentUser() u: AuthUser, @Body() dto: JoinClassDto) {
    return this.classes.join(u.id, dto.code);
  }

  /** Teacher/admin: owned classes. Student: joined classes. */
  @Get()
  async list(@CurrentUser() u: AuthUser) {
    return this.classes.list(u.id, await this.role(u));
  }

  @Get(':id') @Roles('teacher', 'admin')
  async detail(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.classes.detail(u.id, await this.role(u), id);
  }

  @Get(':id/summary') @Roles('teacher', 'admin')
  async summary(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.classes.summary(u.id, await this.role(u), id);
  }
}
