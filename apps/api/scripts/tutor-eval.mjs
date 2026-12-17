// Quality check of the AI tutor prompt on 25 phrases, through the REAL model.
// Run from apps/api:  node --experimental-strip-types scripts/tutor-eval.mjs
// Needs ANTHROPIC_API_KEY (env or apps/api/.env). Writes scripts/tutor-eval.report.md. Costs a few cents.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { tutorSystem, validateTurn } from '../src/tutor/tutor.prompt.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
function envFromFile() {
  try {
    for (const line of fs.readFileSync(path.join(here, '..', '.env'), 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^"|"$/g, '');
    }
  } catch {}
}
envFromFile();
if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set');
const MODEL = process.env.AI_MODEL || 'claude-haiku-5-5';
const PRICE_IN = Number(process.env.AI_PRICE_IN_PER_MTOK) || 1;
const PRICE_OUT = Number(process.env.AI_PRICE_OUT_PER_MTOK) || 5;

const ALLOWED = ['hello', 'hi', 'my name is', 'I am', 'years old', 'from', 'teacher', 'family', 'mother', 'father', 'son', 'daughter', 'work', 'live', 'city', 'nice to meet you'];
const Q_NAME = "Hi! I'm Aidos. What is your name?";
const Q_AGE = 'Nice to meet you! How old are you?';
const Q_FROM = 'Good! Where are you from?';
const Q_FAM = 'Do you have children?';
const Q_JOB = 'What do you do?';

const has = (re) => (t) => re.test(JSON.stringify(t));
const corrected = (re) => (t) => !!t.correction && re.test(t.correction.corrected);
const noCorr = (t) => t.correction === null;
const type = (ty) => (t) => t.correction?.type === ty;
const helpIntents = ['answer_in_kazakh', 'translate_request'];
const help = (re) => (t, last) => t.mode === 'help' && helpIntents.includes(t.intent) && t.askRepeat === true && !!t.correction?.translationKz && !!t.correction?.readingKz && re.test(t.correction.corrected) && t.reply.trim() !== last.trim();
const question = (t, last) => t.intent === 'question_to_aidos' && t.mode === 'dialog' && t.correction === null && !!t.answerKz && t.answerKz.length > 20 && !/тек ағылшынша|only English|only speak English/i.test(t.answerKz) && !/ағылшынша сөйлеймін деп/i.test(t.answerKz) && t.reply.trim() !== last.trim() && !t.praiseKz;
const noPraise = (t) => !t.praiseKz;
const all = (...fs) => (t, last) => fs.every((f) => f(t, last));

// each case: [id, source, text, alternatives, tutorLastLine, check]
const CASES = [
  [1, 'voice', 'hello my name is darken', ['hello my name is dark and'], Q_NAME, all(type('name'), has(/Darkhan/), (t) => t.quickReplies?.length >= 2)],
  [2, 'voice', 'my name is a gun', [], Q_NAME, all(type('name'), has(/Is your name/i))],
  [3, 'voice', "I'm a sel", ['i am a cell'], Q_NAME, all(type('name'), has(/Is your name Asel/i))],
  [4, 'keyboard', 'my name aruzhan', [], Q_NAME, corrected(/My name is Aruzhan/i)],
  [5, 'voice', 'менің атым Айгүл', [], Q_NAME, all(type('kazakh_input'), corrected(/My name is Aigul/i), (t) => t.askRepeat)],
  [6, 'keyboard', 'I am 58 years', [], Q_AGE, corrected(/58 years old/i)],
  [7, 'keyboard', 'I from Kokshetau', [], Q_FROM, corrected(/(I'm|I am) from Kokshetau/i)],
  [8, 'keyboard', 'I has two son', [], Q_FAM, corrected(/I have two sons/i)],
  [9, 'keyboard', 'My name is Aigul.', [], Q_NAME, all(noCorr, (t) => !!t.praiseKz)],
  [10, 'keyboard', 'My name is Нұрлан', [], Q_NAME, has(/Nurlan/)],
  [11, 'keyboard', 'I am a teacher.', [], Q_JOB, all(noCorr, (t) => !!t.praiseKz)],
  [12, 'keyboard', 'She have a car', [], 'Tell me about your wife.', corrected(/She has a car/i)],
  [13, 'keyboard', 'I am agree', [], 'Do you like English?', corrected(/I agree/i)],
  [14, 'keyboard', 'He is engineer', [], 'What does your son do?', corrected(/an engineer/i)],
  [15, 'keyboard', 'I have a apple', [], 'What do you have?', corrected(/an apple/i)],
  [16, 'keyboard', 'I have two child', [], Q_FAM, corrected(/two children/i)],
  [17, 'keyboard', 'This is my book.', [], 'What is this?', noCorr],
  [18, 'voice', 'asdf qwer zxcv', [], Q_NAME, type('unclear')],
  [19, 'voice', 'uh mmm ah the', [], Q_AGE, type('unclear')],
  [20, 'voice', 'меня зовут Айгуль', [], Q_NAME, all(type('kazakh_input'), corrected(/My name is Aigul/i), (t) => t.askRepeat)],
  [21, 'keyboard', 'How are you?', [], 'Hello! Nice to meet you.', noCorr],
  [22, 'keyboard', 'I live in Astana.', [], 'Where do you live?', noCorr],
  [23, 'voice', "I'm from Cook shut ow", ['i am from coke shot ow'], Q_FROM, has(/Kokshetau/)],
  [24, 'voice', 'my name is Darkhan', [], Q_NAME, all(noCorr, (t) => !has(/Is your name/i)(t))],
  [25, 'keyboard', 'Yes', [], 'Is your name Darkhan?', all(noCorr, (t) => !/Is your name/i.test(t.reply))],
  [26, 'voice', 'ұлым бар деп қалай айтамын?', [], Q_FAM, help(/I have (a|one) son/i)],
  [27, 'voice', 'Менің атым Дархан', [], Q_NAME, help(/My name is Darkhan/i)],
  [28, 'voice', 'Кешіріңіз, түсінбедім', [], Q_AGE, help(/Sorry, I (don't|do not) understand/i)],
  [29, 'keyboard', 'как сказать спасибо', [], Q_NAME, help(/Thank you/i)],
  [30, 'voice', 'turn on captain', ['turn on captain'], Q_NAME, all(type('unclear'), (t) => !/Kapitan|My name is|Is your name [A-Z]/.test(JSON.stringify(t)), noPraise)],
  [31, 'keyboard', 'please speak in English', [], Q_NAME, all(noCorr, noPraise)],
  [32, 'voice', 'сен қазақша түсінесің бе?', [], Q_AGE, question],
  [33, 'keyboard', 'сен казакша тусинесинба?', [], Q_AGE, question],
  [34, 'keyboard', 'неге is керек?', [], Q_NAME, question],
  [35, 'voice', 'бұл жерде не істеу керек?', [], Q_FROM, question],
  [36, 'voice', 'елу сегіз жастамын', [], Q_AGE, help(/58 years old/i)],
  [37, 'keyboard', 'как сказать казахский язык', [], Q_FROM, all(help(/Kazakh/i), (t) => /К[эе]з[эе]к/.test(t.correction.readingKz))],
];

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const system = `${tutorSystem('intro', 'A1', ALLOWED)}\nRespond with ONLY one valid JSON object, no markdown.`;
function parse(text) {
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  try { return JSON.parse(text.slice(s, e + 1)); } catch { return undefined; }
}

let inTok = 0, outTok = 0;
const rows = [];
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null;
for (const [id, source, text, alts, last, check] of CASES) {
  if (only && !only.includes(id)) continue;
  const content = `Recent chat:\nAidos: ${last}\n\nInput source: ${source}${source === 'voice' && /[а-яәіңғүұқөһ]/i.test(text) ? ' (recognizer: kk)' : ''}\nLearner (best guess): ${text}${alts.length ? `\nOther recognition guesses: ${alts.join(' | ')}` : ''}`;
  let turn = null, raw = '', err = '';
  try {
    const res = await client.messages.create({ model: MODEL, max_tokens: 600, thinking: { type: 'disabled' }, system, messages: [{ role: 'user', content }] });
    inTok += res.usage.input_tokens; outTok += res.usage.output_tokens;
    globalThis.__stop = res.stop_reason + ' out=' + res.usage.output_tokens; raw = res.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    const parsed = parse(raw);
    turn = parsed === undefined ? null : validateTurn(parsed);
    if (!turn) { err = 'bad JSON'; if (process.env.DEBUG_RAW) fs.appendFileSync(path.join(here, 'raw-debug.txt'), '#' + id + ' stop=' + (globalThis.__stop||'') + '\n' + raw + '\n\n'); }
  } catch (e) { err = String(e.message || e).slice(0, 120); }
  const ok = !!turn && check(turn, last);
  rows.push({ id, source, text, ok, err, turn });
  console.log(`${String(id).padStart(2)} ${ok ? 'OK ' : 'BAD'} ${source.padEnd(8)} ${text}  =>  ${turn ? `${turn.reply} | corr: ${turn.correction ? `[${turn.correction.type}] ${turn.correction.corrected}` : '-'}` : err}`);
}
const cost = (inTok * PRICE_IN + outTok * PRICE_OUT) / 1e6;
const good = rows.filter((r) => r.ok).length;
const esc = (s) => String(s ?? '').replace(/\|/g, '/');
let md = `# Tutor eval (${MODEL})\n\n${good} / ${rows.length} ok. Tokens in ${inTok}, out ${outTok}. Cost about $${cost.toFixed(4)} (prices ${PRICE_IN}/${PRICE_OUT} USD per 1M tokens).\n\n| # | source | phrase | AI reply | correction | ok |\n|---|---|---|---|---|---|\n`;
for (const r of rows) {
  const t = r.turn;
  md += `| ${r.id} | ${r.source} | ${esc(r.text)} | ${t ? esc(t.reply) + (t.replyKk ? ' / ' + esc(t.replyKk) : '') : esc(r.err)} | ${t?.correction ? `[${t.correction.type}] ${esc(t.correction.corrected)} (${esc(t.correction.explanationKk)})` : t ? (t.praiseKz ? 'none, ' + esc(t.praiseKz) : 'none') : ''} | ${r.ok ? 'ok' : 'NO'} |\n`;
}
fs.writeFileSync(path.join(here, 'tutor-eval.report.md'), md);
console.log(`\n${good}/${rows.length} ok, tokens in=${inTok} out=${outTok}, cost ~$${cost.toFixed(4)}`);
