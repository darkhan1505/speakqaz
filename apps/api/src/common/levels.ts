export const LEVELS = ['A1', 'A2', 'B1', 'B2'] as const;
export type Level = (typeof LEVELS)[number];

/** XP needed to reach each CEFR level. */
export const LEVEL_XP: Record<Level, number> = { A1: 0, A2: 150, B1: 400, B2: 800 };

export function levelFromXp(xp: number): Level {
  let result: Level = 'A1';
  for (const l of LEVELS) if (xp >= LEVEL_XP[l]) result = l;
  return result;
}

export function levelRank(l: string): number {
  return Math.max(0, LEVELS.indexOf(l as Level));
}

export function maxLevel(a: string, b: string): Level {
  return LEVELS[Math.max(levelRank(a), levelRank(b))];
}

/** Placement test score (0-15) to level. */
export function levelFromTestScore(score: number): Level {
  if (score <= 4) return 'A1';
  if (score <= 8) return 'A2';
  if (score <= 12) return 'B1';
  return 'B2';
}

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function dayDiff(a: Date, b: Date): number {
  return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 86400000);
}
