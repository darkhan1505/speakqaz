import { BadRequestException } from '@nestjs/common';

const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Validate the exercise JSON shapes used by the app. Returns normalized exercises (ids filled in). */
export function validateExercises(lessonId: string, input: unknown): Record<string, unknown>[] {
  const errs: string[] = [];
  if (!Array.isArray(input) || input.length === 0) throw new BadRequestException({ message: ['exercises must be a non-empty array'] });
  const out = input.map((raw, i) => {
    const at = `exercises[${i}]`;
    if (!isObj(raw)) { errs.push(`${at} must be an object`); return {}; }
    const e = { ...raw };
    if (!isStr(e.prompt)) errs.push(`${at}.prompt is required`);
    if (e.promptKk !== undefined && !isStr(e.promptKk)) errs.push(`${at}.promptKk must be a string`);
    if (e.id === undefined) e.id = `${lessonId}-${i + 1}`;
    else if (!isStr(e.id)) errs.push(`${at}.id must be a string`);
    if (e.type === 'choice' || e.type === 'fill') {
      const opts = e.options;
      if (!Array.isArray(opts) || opts.length < 2 || !opts.every(isStr)) errs.push(`${at}.options must be an array of >= 2 strings`);
      else if (new Set(opts).size !== opts.length) errs.push(`${at}.options must be unique`);
      if (!isStr(e.answer)) errs.push(`${at}.answer must be a string`);
      else if (Array.isArray(opts) && !opts.includes(e.answer)) errs.push(`${at}.answer must be one of options`);
    } else if (e.type === 'match') {
      const pairs = e.pairs;
      if (!Array.isArray(pairs) || pairs.length < 2 || !pairs.every((p) => isObj(p) && isStr(p.left) && isStr(p.right))) {
        errs.push(`${at}.pairs must be an array of >= 2 {left,right} strings`);
      } else {
        const map = e.answer;
        if (!isObj(map)) errs.push(`${at}.answer must be a {left: right} map`);
        else for (const p of pairs as { left: string; right: string }[]) if (map[p.left] !== p.right) errs.push(`${at}.answer[${JSON.stringify(p.left)}] must equal its pair's right`);
      }
    } else errs.push(`${at}.type must be choice | fill | match`);
    return e;
  });
  if (errs.length) throw new BadRequestException({ message: errs });
  return out;
}

export function validateVocabulary(input: unknown): { en: string; kk: string; example?: string }[] {
  const errs: string[] = [];
  if (!Array.isArray(input)) throw new BadRequestException({ message: ['vocabulary must be an array'] });
  const out = input.map((v, i) => {
    if (!isObj(v) || !isStr(v.en) || !isStr(v.kk) || (v.example !== undefined && !isStr(v.example))) {
      errs.push(`vocabulary[${i}] must be {en, kk, example?} strings`);
      return { en: '', kk: '' };
    }
    return { en: v.en, kk: v.kk, ...(v.example ? { example: v.example } : {}) };
  });
  if (errs.length) throw new BadRequestException({ message: errs });
  return out;
}
