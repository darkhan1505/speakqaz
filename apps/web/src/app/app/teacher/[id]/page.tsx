"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Copy, Flame, Share2, Users } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { copyText, shareOrCopy } from "@/lib/share";
import { daysSince } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { RosterStudent } from "@/lib/types";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";
import { SubHeader } from "@/components/m/ui";

const INACTIVE_DAYS = 3;

function StudentCard({ s }: { s: RosterStudent }) {
  const { t } = useI18n();
  const days = daysSince(s.lastActiveAt);
  const inactive = days === null || days >= INACTIVE_DAYS;
  const status = days === null ? t("teacher.neverActive") : days === 0 ? t("teacher.today") : days === 1 ? t("teacher.yesterday") : t("teacher.inactiveDays", { n: days });
  return (
    <li className={cn("rounded-2xl border p-3.5", inactive ? "border-accent/60 bg-accent-soft" : "border-border bg-card")}>
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-[16px] font-bold text-ink-foreground">{s.name.slice(0, 1).toUpperCase()}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold">{s.name}</p>
          <p className={cn("flex items-center gap-1 text-[12.5px] font-medium", inactive ? "text-accent-foreground" : "text-success")}>
            {inactive && <AlertTriangle className="h-3.5 w-3.5" />} {status}
          </p>
        </div>
        <span className="rounded-full bg-secondary px-2.5 py-1 text-[12px] font-bold">{s.level}</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-background/70 px-1 py-2"><p className="text-[15px] font-bold">{s.weeklyMinutes}</p><p className="text-[11px] text-muted-foreground">{t("teacher.minWeek", { n: "" }).trim()}</p></div>
        <div className="rounded-xl bg-background/70 px-1 py-2"><p className="text-[15px] font-bold">{s.lessonsDone}</p><p className="text-[11px] text-muted-foreground">{t("teacher.lessonsShort", { n: "" }).trim()}</p></div>
        <div className="rounded-xl bg-background/70 px-1 py-2"><p className="flex items-center justify-center gap-0.5 text-[15px] font-bold"><Flame className="h-3.5 w-3.5 text-accent" />{s.streak}</p><p className="text-[11px] text-muted-foreground">{t("teacher.streakShort", { n: "" }).trim()}</p></div>
      </div>
      {s.topMistakes.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {s.topMistakes.slice(0, 3).map((m) => (
            <span key={m.pattern} className="rounded-full bg-destructive/10 px-2.5 py-1 text-[12px] font-medium text-destructive">{m.pattern} · {m.count}</span>
          ))}
        </div>
      )}
    </li>
  );
}

export default function ClassPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useI18n();
  const detail = useQuery({ queryKey: ["class", id], queryFn: () => api.classDetail(id) });
  const stats = useQuery({ queryKey: ["class-summary", id], queryFn: () => api.classStats(id) });

  const roster = useMemo(() => {
    const list = [...(detail.data?.students ?? [])];
    // most recently active first; never-active students last
    return list.sort((a, b) => (b.lastActiveAt ? new Date(b.lastActiveAt).getTime() : -1) - (a.lastActiveAt ? new Date(a.lastActiveAt).getTime() : -1));
  }, [detail.data]);

  const d = detail.data;
  const s = stats.data;
  return (
    <div>
      <SubHeader title={d?.name ?? t("teacher.title")} href="/app/teacher" />
      <div className="space-y-5 px-5 pb-10 pt-5">
        {detail.isLoading && (<><Skeleton className="h-36" /><Skeleton className="h-48" /></>)}
        {detail.isError && <ErrorState onRetry={() => detail.refetch()} />}
        {d && (
          <>
            <section className="card-ink rounded-3xl p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">{t("teacher.code")}</p>
              <p className="mt-1 font-mono text-[34px] font-bold tracking-[0.2em]">{d.joinCode}</p>
              <div className="mt-4 flex gap-2.5">
                <button type="button" onClick={async () => { if (await copyText(d.joinCode)) toast.success(t("teacher.copied")); }} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white/10 text-[15px] font-semibold active:scale-[0.98]"><Copy className="h-4 w-4" /> {t("teacher.copy")}</button>
                <button type="button" onClick={() => shareOrCopy({ text: t("teacher.shareText", { code: d.joinCode }), url: `${window.location.origin}/app/profile/join`, kind: "class_code", copiedMsg: t("teacher.copied") })} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-card text-[15px] font-semibold text-foreground active:scale-[0.98]"><Share2 className="h-4 w-4" /> {t("teacher.share")}</button>
              </div>
            </section>

            {s && (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("teacher.summary")}</h2>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { v: `${s.activeThisWeek}/${s.studentCount}`, l: t("teacher.active") },
                    { v: String(s.avgWeeklyMinutes), l: t("teacher.avgMin") },
                    { v: String(s.avgStreak), l: t("teacher.avgStreak") },
                    { v: String(s.totalLessonsDone), l: t("teacher.lessonsTotal") },
                  ].map((c) => (
                    <div key={c.l} className="card-soft rounded-2xl p-4">
                      <p className="text-[24px] font-bold leading-none">{c.v}</p>
                      <p className="mt-1.5 text-[12.5px] text-muted-foreground">{c.l}</p>
                    </div>
                  ))}
                </div>
                {Object.keys(s.levels).length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-[12.5px] text-muted-foreground">{t("teacher.levels")}:</span>
                    {Object.entries(s.levels).map(([lv, n]) => <span key={lv} className="rounded-full bg-secondary px-3 py-1 text-[13px] font-semibold">{lv} · {n}</span>)}
                  </div>
                )}
              </section>
            )}

            {s && (
              <section className="card-soft rounded-3xl p-4">
                <h2 className="text-[16px] font-semibold">{t("teacher.topMistakes")}</h2>
                {s.topMistakes.length === 0 ? (
                  <p className="mt-2 text-[14px] text-muted-foreground">{t("teacher.noMistakes")}</p>
                ) : (
                  <ul className="mt-2 divide-y divide-border">
                    {s.topMistakes.map((m) => (
                      <li key={m.pattern} className="flex min-h-[48px] items-center justify-between gap-3 py-2">
                        <span className="text-[15px] font-medium">{m.pattern}</span>
                        <span className="rounded-full bg-destructive/10 px-2.5 py-0.5 text-[12.5px] font-semibold text-destructive">{t("teacher.mistakeCount", { n: m.count })}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            <section>
              <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("teacher.roster")} · {roster.length}</h2>
              {roster.length === 0 ? (
                <EmptyState icon={Users} title={t("teacher.empty")} />
              ) : (
                <ul className="space-y-2.5">{roster.map((st) => <StudentCard key={st.id} s={st} />)}</ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
