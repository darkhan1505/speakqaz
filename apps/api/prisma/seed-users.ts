import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/auth/password.js';

// Runs AFTER prisma/seed.ts (which recreates the demo student). Idempotent.
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = (n: number) => Array.from({ length: n }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('');

async function upsertUser(email: string, name: string, password: string, role: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  const data = { name, role, passwordHash: await hashPassword(password) };
  if (existing) return prisma.user.update({ where: { id: existing.id }, data: { ...data, referralCode: existing.referralCode ?? code(8) } });
  return prisma.user.create({ data: { email, ...data, referralCode: code(8), level: 'B1', grade: 4 } });
}

async function main() {
  // any user (e.g. the demo student recreated by seed.ts) without a referral/friend code gets one
  for (const u of await prisma.user.findMany({ where: { referralCode: null }, select: { id: true } })) {
    await prisma.user.update({ where: { id: u.id }, data: { referralCode: code(8) } });
  }
  const teacher = await upsertUser('teacher@speakqaz.kz', 'Айгүл мұғалім', 'teacher12345', 'teacher');
  await upsertUser('admin@speakqaz.kz', 'Admin', 'admin12345', 'admin');

  let cls = await prisma.classroom.findFirst({ where: { teacherId: teacher.id, name: '3-A сынып' } });
  if (!cls) cls = await prisma.classroom.create({ data: { name: '3-A сынып', teacherId: teacher.id, joinCode: 'DEMO3A' } });
  const demo = await prisma.user.findUnique({ where: { email: 'demo@speakqaz.kz' } });
  if (demo) {
    await prisma.classMember.upsert({
      where: { classId_userId: { classId: cls.id, userId: demo.id } }, create: { classId: cls.id, userId: demo.id }, update: {},
    });
  }
  console.log(`Seeded teacher@speakqaz.kz, admin@speakqaz.kz, class "${cls.name}" (join code ${cls.joinCode})${demo ? ', demo student joined' : ''}`);
}

main().finally(() => prisma.$disconnect());
