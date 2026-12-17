// Usage: node content/validate.mjs   (validates lessons.json, test-questions.json, tips.json)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const load = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const errors = [];
const err = (m) => errors.push(m);
const str = (x) => typeof x === 'string' && x.trim().length > 0;
const hasKazakh = (s) => /[А-Яа-яӘәҒғҚқҢңӨөҰұҮүІіҺһ]/.test(s);

const lessons = load('lessons.json');
const tests = load('test-questions.json');
let tips = null;
try { tips = load('tips.json'); } catch { err('tips.json missing'); }

// ---- lessons ----
const slugs = new Set(), orders = new Set();
const LEVELS = { A1: 0, A2: 0 };
let totalEx = 0, totalVocab = 0;
for (const l of lessons) {
  const w = `lesson "${l.id}"`;
  for (const k of ['id', 'slug', 'title', 'titleKk', 'topic', 'level']) if (!str(l[k])) err(`${w}: missing ${k}`);
  if (l.id !== l.slug) err(`${w}: id !== slug`);
  if (slugs.has(l.slug)) err(`${w}: duplicate slug`); slugs.add(l.slug);
  if (!Number.isInteger(l.order)) err(`${w}: order not integer`);
  if (orders.has(l.order)) err(`${w}: duplicate order ${l.order}`); orders.add(l.order);
  if (!(l.level in LEVELS)) err(`${w}: bad level ${l.level}`); else LEVELS[l.level]++;
  if (!Number.isInteger(l.durationMin) || l.durationMin <= 0) err(`${w}: bad durationMin`);
  if (l.videoUrl !== undefined && !str(l.videoUrl)) err(`${w}: bad videoUrl`);
  if (str(l.titleKk) && !hasKazakh(l.titleKk)) err(`${w}: titleKk has no Cyrillic`);

  const v = l.vocabulary;
  if (!Array.isArray(v) || v.length < 10 || v.length > 14) err(`${w}: vocabulary must have 10-14 items (has ${v?.length})`);
  const en = new Set(), kk = new Set();
  for (const it of v ?? []) {
    if (!str(it.en) || !str(it.kk)) err(`${w}: vocab item with empty en/kk`);
    if (it.example !== undefined && !str(it.example)) err(`${w}: empty example for ${it.en}`);
    if (en.has(it.en?.toLowerCase())) err(`${w}: duplicate vocab en "${it.en}"`); en.add(it.en?.toLowerCase());
    if (kk.has(it.kk?.toLowerCase())) err(`${w}: duplicate vocab kk "${it.kk}"`); kk.add(it.kk?.toLowerCase());
  }

  const ex = l.exercises;
  if (!Array.isArray(ex) || ex.length !== 6) err(`${w}: must have 6 exercises (has ${ex?.length})`);
  const ids = new Set(); const types = new Set();
  for (const e of ex ?? []) {
    const x = `${w} exercise "${e.id}"`;
    totalEx++; types.add(e.type);
    if (!str(e.id) || ids.has(e.id)) err(`${x}: missing/duplicate id`); ids.add(e.id);
    if (!str(e.prompt) || !str(e.promptKk)) err(`${x}: empty prompt/promptKk`);
    if (e.explanationKk !== undefined && !str(e.explanationKk)) err(`${x}: empty explanationKk`);
    if (e.type === 'choice' || e.type === 'fill') {
      if (!Array.isArray(e.options) || e.options.length < 2 || !e.options.every(str)) err(`${x}: bad options`);
      else {
        if (new Set(e.options).size !== e.options.length) err(`${x}: duplicate options`);
        if (!e.options.includes(e.answer)) err(`${x}: answer "${e.answer}" not among options`);
      }
      if (e.type === 'fill' && !e.prompt.includes('___')) err(`${x}: fill prompt lacks ___`);
    } else if (e.type === 'match') {
      const p = e.pairs;
      if (!Array.isArray(p) || p.length < 4 || p.length > 6) err(`${x}: match needs 4-6 pairs`);
      else {
        const lefts = new Set(), rights = new Set();
        for (const q of p) {
          if (!str(q.left) || !str(q.right)) err(`${x}: empty pair`);
          lefts.add(q.left); rights.add(q.right);
          if (!e.answer || e.answer[q.left] !== q.right) err(`${x}: answer map mismatch for "${q.left}"`);
        }
        if (lefts.size !== p.length || rights.size !== p.length) err(`${x}: duplicate pair sides`);
        if (Object.keys(e.answer ?? {}).length !== p.length) err(`${x}: answer map size mismatch`);
      }
    } else err(`${x}: unknown type ${e.type}`);
  }
  if (!(types.has('choice') && types.has('fill') && types.has('match'))) err(`${w}: should mix choice/fill/match`);
  totalVocab += v?.length ?? 0;

  if (l.tips !== undefined) {
    if (!Array.isArray(l.tips) || !l.tips.length || !l.tips.every(str)) err(`${w}: bad tips`);
    else if (!l.tips.every(hasKazakh)) err(`${w}: a tip has no Cyrillic`);
    if (tips && JSON.stringify(tips[l.slug]) !== JSON.stringify(l.tips)) err(`${w}: tips.json out of sync`);
  }
}
const sortedOrders = [...orders].sort((a, b) => a - b);
if (sortedOrders.some((o, i) => o !== i + 1)) err('orders must be 1..N contiguous');
if (lessons.length !== 40) err(`expected 40 lessons, got ${lessons.length}`);
if (LEVELS.A1 !== 24 || LEVELS.A2 !== 16) err(`expected 24 A1 + 16 A2, got ${LEVELS.A1}/${LEVELS.A2}`);
// level must be non-decreasing along order
const byOrder = [...lessons].sort((a, b) => a.order - b.order);
for (let i = 1; i < byOrder.length; i++) if (byOrder[i].level < byOrder[i - 1].level) err(`level goes back at ${byOrder[i].id}`);

// ---- test questions ----
const qIds = new Set(); const qLv = {};
for (const q of tests) {
  const w = `question ${q.id}`;
  if (!Number.isInteger(q.id) || qIds.has(q.id)) err(`${w}: bad/duplicate id`); qIds.add(q.id);
  if (!str(q.prompt)) err(`${w}: empty prompt`);
  if (!Array.isArray(q.options) || q.options.length !== 3 || !q.options.every(str) || new Set(q.options).size !== 3) err(`${w}: need 3 distinct options`);
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.options?.length ?? 0)) err(`${w}: answer index out of range`);
  if (!['A1', 'A2', 'B1', 'B2'].includes(q.level)) err(`${w}: bad level`);
  qLv[q.level] = (qLv[q.level] ?? 0) + 1;
}
if (tests.length !== 30) err(`expected 30 questions, got ${tests.length}`);
const ansDist = [0, 0, 0]; tests.forEach((q) => ansDist[q.answer]++);

console.log(`Lessons: ${lessons.length} (A1 ${LEVELS.A1}, A2 ${LEVELS.A2}), vocabulary ${totalVocab}, exercises ${totalEx}`);
console.log(`Questions: ${tests.length} by level ${JSON.stringify(qLv)}, answer positions ${JSON.stringify(ansDist)}`);
if (errors.length) { console.log(`\nFAILED with ${errors.length} error(s):`); errors.forEach((e) => console.log(' - ' + e)); process.exit(1); }
console.log('\nOK: all checks passed');
