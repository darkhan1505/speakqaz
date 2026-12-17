import type { Lang } from "@/i18n";
import type { LessonSummary } from "./types";

const DAYS: Record<Lang, string[]> = {
  kk: ["Жк", "Дс", "Сс", "Ср", "Бс", "Жм", "Сн"],
};
const EN_DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** The API returns `day` as an ISO date or an English weekday name; show a short localized label. */
export function dayLabel(day: string, lang: Lang): string {
  if (/^\d{4}-\d{2}-\d{2}/.test(day)) {
    const d = new Date(day.slice(0, 10) + "T12:00:00");
    if (!Number.isNaN(d.getTime())) return DAYS[lang][d.getDay()];
  }
  const idx = EN_DAYS.indexOf(day.slice(0, 3).toLowerCase());
  return idx >= 0 ? DAYS[lang][idx] : day;
}

const LEVELS = ["A1", "A2", "B1", "B2"];
export function nextLevel(level: string): string {
  const i = LEVELS.indexOf(level);
  return i >= 0 && i < LEVELS.length - 1 ? LEVELS[i + 1] : level;
}

export type LessonStatus = "done" | "current" | "locked" | "open";

export function withStatus(lessons: LessonSummary[]): (LessonSummary & { status: LessonStatus })[] {
  const sorted = [...lessons].sort((a, b) => a.order - b.order);
  let currentFound = false;
  return sorted.map((l) => {
    if (l.completed) return { ...l, status: "done" as const };
    if (l.locked) return { ...l, status: "locked" as const };
    if (!currentFound) {
      currentFound = true;
      return { ...l, status: "current" as const };
    }
    return { ...l, status: "open" as const };
  });
}

export function nextLessonAfter(lessons: LessonSummary[], id: string | number): LessonSummary | null {
  const sorted = [...lessons].sort((a, b) => a.order - b.order);
  const i = sorted.findIndex((l) => String(l.id) === String(id));
  if (i < 0) return null;
  return sorted[i + 1] ?? null;
}

export function lessonTitle(l: { title: string; titleKk: string }, lang: Lang): string {
  return lang === "kk" ? l.titleKk || l.title : l.title || l.titleKk;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("ru-RU");
}
