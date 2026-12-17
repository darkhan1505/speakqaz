"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, Lock, Play, Star } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { lessonTitle, withStatus } from "@/lib/format";
import { queryKeys } from "@/lib/session";
import { cn } from "@/lib/utils";
import { ProgressRing } from "@/components/progress-ring";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";

/** Horizontal wobble (px) so the lessons form a winding path rather than a list. */
const WOBBLE = [0, 34, 56, 34, 0, -34, -56, -34];

export default function LearnPage() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const q = useQuery({ queryKey: queryKeys.lessons, queryFn: api.lessons });

  if (q.isLoading) return <div className="space-y-4"><Skeleton className="h-16" /><Skeleton className="h-40" /><Skeleton className="h-32" /></div>;
  if (q.isError || !q.data) return <ErrorState onRetry={() => q.refetch()} />;
  if (q.data.length === 0) return <EmptyState title={t("dash.noLessons")} text={t("dash.noLessonsText")} />;

  const list = withStatus(q.data);
  const totalDone = list.filter((l) => l.status === "done").length;
  const totalMin = list.reduce((a, l) => a + l.durationMin, 0);
  const have = Array.from(new Set(list.map((l) => String(l.level))));
  const levels = [...have, ...["B1", "B2"].filter((l) => !have.includes(l))];

  return (
    <div>
      <h1 className="text-[30px] font-black tracking-tight">{t("m.learnTitle")}</h1>
      <p className="mt-1 text-[15px] font-semibold leading-snug text-muted-foreground">{t("m.learnSub")}</p>
      <p className="mt-3 inline-flex rounded-full bg-primary-soft px-4 py-1.5 text-[13px] font-extrabold text-primary">{t("m2.learnSummary", { done: totalDone, total: list.length, min: totalMin })}</p>

      <div className="mt-6 space-y-8">
        {levels.map((level) => {
          const items = list.filter((l) => String(l.level) === level);
          const done = items.filter((l) => l.status === "done").length;
          const accessible = items.some((l) => l.status !== "locked");
          const soon = items.length === 0;
          const finished = !soon && done === items.length;
          const showLessons = expanded[level] ?? (accessible && !finished);
          const pct = soon ? 0 : Math.round((done / items.length) * 100);
          return (
            <section key={level} aria-label={t("m.courseTitle", { level })}>
              <button
                type="button"
                disabled={soon}
                onClick={() => setExpanded((e) => ({ ...e, [level]: !showLessons }))}
                aria-expanded={showLessons}
                className={cn("flex w-full items-center gap-4 rounded-[28px] p-4 text-left", accessible ? "card-ink shadow-lift" : "card-soft")}
              >
                {accessible ? (
                  <ProgressRing value={pct} size={60} stroke={7} label={level} tone="invert" />
                ) : (
                  <span className="grid h-[60px] w-[60px] shrink-0 place-items-center rounded-full bg-secondary text-[18px] font-black text-muted-foreground">{level}</span>
                )}
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[12px] font-extrabold uppercase tracking-[0.08em]", accessible ? "text-[hsl(42_100%_68%)]" : "text-muted-foreground")}>{soon ? t("m.soon") : finished ? t("dash.done") : t("m.levelCaption", { level })}</span>
                  <span className="mt-0.5 block text-[18px] font-black leading-snug">{t(`m.level${level}`)}</span>
                  {!soon && <span className={cn("block text-[13px] font-bold", accessible ? "opacity-80" : "text-muted-foreground")}>{t("m.lessonsOf", { done, total: items.length })}</span>}
                </span>
                {!soon && <ChevronDown className={cn("h-5 w-5 shrink-0 transition-transform", showLessons && "rotate-180")} />}
              </button>

              {showLessons && (
                <ol className="relative mt-5 flex flex-col items-center">
                  <span className="absolute inset-y-6 left-1/2 w-1 -translate-x-1/2 rounded-full bg-border" aria-hidden="true" />
                  {items.map((l, i) => {
                    const locked = l.status === "locked";
                    const current = l.status === "current";
                    const isDone = l.status === "done";
                    return (
                      <li key={l.id} className="relative z-10 flex w-full flex-col items-center pb-5 last:pb-0" style={{ transform: `translateX(${WOBBLE[i % WOBBLE.length]}px)` }}>
                        {current && <span className="mb-2 rounded-full bg-ink px-3 py-1 text-[12px] font-extrabold text-ink-foreground shadow-soft">{t("m.begin")}</span>}
                        <button
                          type="button"
                          aria-label={`${l.order}. ${lessonTitle(l, lang)}`}
                          onClick={() => (locked ? toast(t("m.lockedToast")) : router.push(`/app/lesson/${l.id}`))}
                          className={cn(
                            "press relative grid place-items-center rounded-full border-4 border-background text-[22px] font-black",
                            current ? "h-[76px] w-[76px] bg-accent text-accent-foreground [--press:36_90%_32%]" : "h-16 w-16",
                            isDone && "bg-primary text-primary-foreground [--press:178_70%_14%]",
                            locked && "bg-secondary text-muted-foreground [--press:40_20%_78%]",
                            !current && !isDone && !locked && "bg-card text-primary [--press:40_20%_78%]",
                          )}
                        >
                          {current && <span className="absolute inset-0 rounded-full bg-accent" style={{ animation: "sq-pulse-ring 1.8s ease-out infinite" }} aria-hidden="true" />}
                          <span className="relative">{isDone ? <Check className="h-7 w-7" strokeWidth={3.5} /> : locked ? <Lock className="h-6 w-6" /> : current ? <Play className="h-7 w-7 fill-current" /> : l.order}</span>
                          {isDone && <Star className="absolute -right-1 -top-1 h-5 w-5 fill-accent text-accent" aria-hidden="true" />}
                        </button>
                        <span className={cn("mt-2 max-w-[170px] text-center text-[14px] font-extrabold leading-tight", locked && "text-muted-foreground")}>{lessonTitle(l, lang)}</span>
                        <span className="text-[12px] font-bold text-muted-foreground">{t("m.min", { n: l.durationMin })}</span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </div>
      <Link href="/test" className="mt-8 block rounded-2xl border-2 border-dashed border-primary/40 py-3.5 text-center text-[15px] font-extrabold text-primary">{t("m.levelTest")} →</Link>
    </div>
  );
}
