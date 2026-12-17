import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import { JwtGuard } from '../auth/jwt.guard.js';
import { Roles, RolesGuard } from '../common/roles.js';
import { AdminService } from './admin.service.js';

export class GrantProDto {
  @IsOptional() @IsInt() @Min(1) @Max(3650) days?: number;
}
export class SetRoleDto {
  @IsIn(['student', 'teacher', 'admin']) role: string;
}

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtGuard, RolesGuard)
@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Post('lessons') createLesson(@Body() b: Record<string, unknown>) { return this.admin.createLesson(b); }
  @Put('lessons/:id') updateLesson(@Param('id') id: string, @Body() b: Record<string, unknown>) { return this.admin.updateLesson(id, b); }
  @Delete('lessons/:id') deleteLesson(@Param('id') id: string) { return this.admin.deleteLesson(id); }

  @Get('questions') questions() { return this.admin.listQuestions(); }
  @Post('questions') createQuestion(@Body() b: Record<string, unknown>) { return this.admin.createQuestion(b); }
  @Put('questions/:id') updateQuestion(@Param('id', ParseIntPipe) id: number, @Body() b: Record<string, unknown>) { return this.admin.updateQuestion(id, b); }
  @Delete('questions/:id') deleteQuestion(@Param('id', ParseIntPipe) id: number) { return this.admin.deleteQuestion(id); }

  @Get('users') users(@Query('q') q?: string) { return this.admin.listUsers(q); }
  @Post('users/:id/grant-pro') @HttpCode(200)
  grantPro(@Param('id') id: string, @Body() dto: GrantProDto) { return this.admin.grantPro(id, dto.days ?? 30); }
  @Post('users/:id/role') @HttpCode(200)
  setRole(@Param('id') id: string, @Body() dto: SetRoleDto) { return this.admin.setRole(id, dto.role); }

  @Get('usage') usage(@Query('days') days?: string) { return this.admin.usage(Math.min(90, Number(days) || 14)); }
  @Get('metrics') metrics(@Query('days') days?: string) { return this.admin.metrics(Number(days) || 30); }
  @Post('leagues/close') @HttpCode(200)
  closeLeagues(@Body() b: { weekStart?: string }) { return this.admin.closeLeagueWeek(b?.weekStart); }
}
