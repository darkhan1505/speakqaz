/**
 * Idempotent content loader for lessons + placement test questions.
 *
 * Usage from seed.ts (or any script):
 *   import { seedContent } from './seed-lessons.js';
 *   await seedContent(prisma);
 *
 * Reads ../../../content/lessons.json and test-questions.json (repo-root /content).
 * Lesson `id` == `slug` (the Lesson model has no slug column), so upsert is by id.
 * `tips` is NOT stored: the Lesson table has no tips column; tips live in content/tips.json (keyed by slug).
 * `order` is @unique, so existing rows are first moved out of the way, then upserted.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const contentDir = resolve(here, '../../../content');
const readJson = <T>(f: string): T => JSON.parse(readFileSync(resolve(contentDir, f), 'utf8')) as T;

interface LessonJson {
  id: string; slug: string; title: string; titleKk: string; topic: string; level: string;
  order: number; durationMin: number; videoUrl?: string;
  vocabulary: { en: string; kk: string; example?: string }[];
  exercises: Record<string, unknown>[];
  tips?: string[];
}
interface QuestionJson { id: number; prompt: string; options: string[]; answer: number; level: string }

// Minimal structural type so this file does not depend on the generated client path.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PrismaLike = any;

export async function seedContent(prisma: PrismaLike): Promise<{ lessons: number; questions: number }> {
  const lessons = readJson<LessonJson[]>('lessons.json');
  const questions = readJson<QuestionJson[]>('test-questions.json');

  // Free up the unique `order` slots held by these lessons (safe to re-run).
  await prisma.lesson.updateMany({ where: { id: { in: lessons.map((l) => l.id) } }, data: { order: { increment: 100000 } } });

  for (const l of lessons) {
    const data = {
      title: l.title, titleKk: l.titleKk, topic: l.topic, level: l.level, order: l.order,
      durationMin: l.durationMin, videoUrl: l.videoUrl ?? null,
      vocabulary: l.vocabulary.map(({ en, kk, example }) => ({ en, kk, ...(example ? { example } : {}) })),
      exercises: l.exercises,
    };
    await prisma.lesson.upsert({ where: { id: l.id }, create: { id: l.id, ...data }, update: data });
  }

  for (const q of questions) {
    const data = { prompt: q.prompt, options: q.options, answer: q.answer, level: q.level };
    await prisma.testQuestion.upsert({ where: { id: q.id }, create: { id: q.id, ...data }, update: data });
  }

  return { lessons: lessons.length, questions: questions.length };
}
