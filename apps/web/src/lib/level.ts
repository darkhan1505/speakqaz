import type { LessonSummary } from "@/lib/types";

export interface LevelStat {
  level: string;
  total: number;
  done: number;
}

/**
 * Single source of truth for "which level is the learner on": computed from the lesson list only.
 * Used by the dashboard and the certificate so both always show the same level and counts.
 */
export function levelStats(list: Pick<LessonSummary, "level" | "completed">[]): LevelStat[] {
  const levels = Array.from(new Set(list.map((l) => String(l.level))));
  return levels.map((level) => {
    const items = list.filter((l) => String(l.level) === level);
    return { level, total: items.length, done: items.filter((l) => l.completed).length };
  });
}

/** The level being studied now: the first one with unfinished lessons (the last one if everything is done). */
export function currentLevel(stats: LevelStat[]): LevelStat {
  return stats.find((s) => s.done < s.total) ?? stats[stats.length - 1] ?? { level: "A1", total: 0, done: 0 };
}

/** The highest fully completed level, if any (the one the certificate is issued for). */
export function earnedLevel(stats: LevelStat[]): LevelStat | undefined {
  return stats.filter((s) => s.total > 0 && s.done === s.total).at(-1);
}
