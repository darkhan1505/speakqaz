import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedContent } from './seed-lessons.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
seedContent(prisma)
  .then((r) => console.log('Content seeded:', r))
  .finally(() => prisma.$disconnect());
