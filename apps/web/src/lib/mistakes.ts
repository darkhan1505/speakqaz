import type { WeeklyReport } from "./types";

/** The API returns `mistakesTop` items as { pattern, explanationKk } (older shapes: string / { text|mistake, count }). */
export function mistakeList(raw: WeeklyReport["mistakesTop"] | undefined) {
  return (raw ?? [])
    .map((m) => {
      if (typeof m === "string") return { text: m, count: undefined as number | undefined, explain: "" };
      const o = m as { pattern?: string; text?: string; mistake?: string; count?: number; explanationKk?: string };
      return { text: o.pattern ?? o.text ?? o.mistake ?? "", count: o.count, explain: o.explanationKk ?? "" };
    })
    .filter((m) => m.text);
}
