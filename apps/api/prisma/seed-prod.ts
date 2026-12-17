import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/auth/password.js';
import { seedContent } from './seed-lessons.js';

/**
 * Production seed: content (lessons + placement questions) and 3 accounts whose
 * passwords come from env vars. No demo history, no well-known passwords.
 * Env: DATABASE_URL, SEED_DEMO_PASSWORD, SEED_TEACHER_PASSWORD, SEED_ADMIN_PASSWORD. Idempotent.
 */
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = (n: number) => Array.from({ length: n }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');

function need(k: string): string {
  const v = process.env[k];
  if (!v || v.length < 12) throw new Error(`${k} must be set (min 12 chars)`);
  return v;
}

async function upsertUser(email: string, name: string, password: string, role: string, extra: Record<string, unknown> = {}) {
  const existing = await prisma.user.findUnique({ where: { email } });
  const data = { name, role, passwordHash: await hashPassword(password) };
  if (existing) return prisma.user.update({ where: { id: existing.id }, data: { ...data, referralCode: existing.referralCode ?? code(8) } });
  return prisma.user.create({ data: { email, ...data, referralCode: code(8), ...extra } });
}

async function main() {
  const demoPw = need('SEED_DEMO_PASSWORD');
  const teacherPw = need('SEED_TEACHER_PASSWORD');
  const adminPw = need('SEED_ADMIN_PASSWORD');
  const content = await seedContent(prisma);
  const demo = await upsertUser('demo@speakqaz.kz', 'Аружан', demoPw, 'student', { grade: 3, level: 'A1' });
  const teacher = await upsertUser('teacher@speakqaz.kz', 'Айгүл мұғалім', teacherPw, 'teacher', { grade: 4, level: 'B1' });
  await upsertUser('admin@speakqaz.kz', 'Admin', adminPw, 'admin', { grade: 4, level: 'B1' });
  let cls = await prisma.classroom.findFirst({ where: { teacherId: teacher.id, name: '3-A сынып' } });
  if (!cls) cls = await prisma.classroom.create({ data: { name: '3-A сынып', teacherId: teacher.id, joinCode: 'DEMO3A' } });
  await prisma.classMember.upsert({
    where: { classId_userId: { classId: cls.id, userId: demo.id } }, create: { classId: cls.id, userId: demo.id }, update: {},
  });
  console.log(`Seeded ${content.lessons} lessons, ${content.questions} questions, 3 accounts, class ${cls.joinCode}`);
}

main().finally(() => prisma.$disconnect());
