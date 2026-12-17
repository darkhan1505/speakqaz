import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomCode, weekStart } from '../common/time.js';
import { EventsService } from '../events/events.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { weeklyStats } from '../social/weekly.js';

@Injectable()
export class ClassesService {
  constructor(private readonly prisma: PrismaService, private readonly events: EventsService) {}

  async create(teacherId: string, name: string) {
    for (let i = 0; i < 5; i++) {
      try {
        const c = await this.prisma.classroom.create({ data: { name, teacherId, joinCode: randomCode(6) } });
        return { id: c.id, name: c.name, joinCode: c.joinCode, createdAt: c.createdAt.toISOString() };
      } catch {
        /* joinCode collision: retry */
      }
    }
    throw new BadRequestException('Could not create class');
  }

  async join(userId: string, code: string) {
    const c = await this.prisma.classroom.findUnique({ where: { joinCode: code.trim().toUpperCase() }, include: { teacher: { select: { name: true } } } });
    if (!c) throw new NotFoundException('Class not found');
    if (c.teacherId === userId) throw new BadRequestException('You teach this class');
    await this.prisma.classMember.upsert({ where: { classId_userId: { classId: c.id, userId } }, create: { classId: c.id, userId }, update: {} });
    void this.events.emit('class_join', userId, { classId: c.id });
    return { id: c.id, name: c.name, teacher: c.teacher.name };
  }

  async list(userId: string, role: string) {
    if (role === 'teacher' || role === 'admin') {
      const rows = await this.prisma.classroom.findMany({
        where: role === 'admin' ? {} : { teacherId: userId }, orderBy: { createdAt: 'desc' }, include: { _count: { select: { members: true } } },
      });
      return rows.map((c) => ({ id: c.id, name: c.name, joinCode: c.joinCode, studentCount: c._count.members, createdAt: c.createdAt.toISOString() }));
    }
    const rows = await this.prisma.classMember.findMany({ where: { userId }, include: { classroom: { include: { teacher: { select: { name: true } } } } } });
    return rows.map((m) => ({ id: m.classroom.id, name: m.classroom.name, teacher: m.classroom.teacher.name, joinedAt: m.joinedAt.toISOString() }));
  }

  private async owned(userId: string, role: string, id: string) {
    const c = await this.prisma.classroom.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Class not found');
    if (c.teacherId !== userId && role !== 'admin') throw new ForbiddenException('Not your class');
    return c;
  }

  private async roster(classId: string) {
    const members = await this.prisma.classMember.findMany({ where: { classId }, include: { user: true } });
    const ids = members.map((m) => m.userId);
    const ws = weekStart();
    const since30 = new Date(Date.now() - 30 * 86400000);
    const [stats, done, mistakes] = await Promise.all([
      weeklyStats(this.prisma, ids, ws),
      this.prisma.lessonProgress.groupBy({ by: ['userId'], where: { userId: { in: ids } }, _count: { _all: true } }),
      this.prisma.mistake.findMany({ where: { userId: { in: ids }, createdAt: { gte: since30 } }, select: { userId: true, pattern: true } }),
    ]);
    const doneMap = new Map(done.map((d) => [d.userId, d._count._all]));
    const top = (rows: { pattern: string }[]) => {
      const c = new Map<string, number>();
      for (const r of rows) c.set(r.pattern, (c.get(r.pattern) ?? 0) + 1);
      return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([pattern, count]) => ({ pattern, count }));
    };
    const students = members.map((m) => ({
      id: m.userId, name: m.user.name, level: m.user.level, streak: m.user.streak,
      weeklyMinutes: stats(m.userId).minutes, weeklyXp: stats(m.userId).xp,
      lessonsDone: doneMap.get(m.userId) ?? 0,
      lastActiveAt: m.user.lastActiveAt ? m.user.lastActiveAt.toISOString() : null,
      topMistakes: top(mistakes.filter((x) => x.userId === m.userId)),
    })).sort((a, b) => a.name.localeCompare(b.name));
    return { students, classMistakes: top(mistakes) };
  }

  async detail(userId: string, role: string, id: string) {
    const c = await this.owned(userId, role, id);
    const { students } = await this.roster(id);
    return { id: c.id, name: c.name, joinCode: c.joinCode, students };
  }

  async summary(userId: string, role: string, id: string) {
    const c = await this.owned(userId, role, id);
    const { students, classMistakes } = await this.roster(id);
    const n = students.length;
    const weekAgo = Date.now() - 7 * 86400000;
    return {
      id: c.id, name: c.name, studentCount: n,
      activeThisWeek: students.filter((s) => s.weeklyMinutes > 0).length,
      avgWeeklyMinutes: n ? Math.round(students.reduce((a, s) => a + s.weeklyMinutes, 0) / n) : 0,
      avgStreak: n ? Math.round((students.reduce((a, s) => a + s.streak, 0) / n) * 10) / 10 : 0,
      totalLessonsDone: students.reduce((a, s) => a + s.lessonsDone, 0),
      levels: students.reduce<Record<string, number>>((m, s) => ((m[s.level] = (m[s.level] ?? 0) + 1), m), {}),
      topMistakes: classMistakes,
      inactive: students.filter((s) => !s.lastActiveAt || new Date(s.lastActiveAt).getTime() < weekAgo).map((s) => ({ id: s.id, name: s.name, lastActiveAt: s.lastActiveAt })),
    };
  }
}
