"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, Cell, ResponsiveContainer, XAxis } from "recharts";
import { Award, ChartColumn, ChevronRight, Flame, Shield, UserPlus, Users, Zap } from "lucide-react";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { dayLabel, formatNumber, nextLevel } from "@/lib/format";
import { queryKeys } from "@/lib/session";
import { ProgressRing } from "@/components/progress-ring";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";
import { WeeklyGoalCard } from "@/components/app/goal";
import { AidosSay } from "@/components/aidos";
import { AIDOS_LINES } from "@/lib/aidos";

export default function ResultsPage() {
  const { t, lang } = useI18n();
  const q = useQuery({ queryKey: queryKeys.progress, queryFn: api.progress });
  if (q.isLoading) return <div className="space-y-4"><Skeleton className="h-14 w-40" /><Skeleton className="h-44" /><Skeleton className="h-56" /></div>;
  if (q.isError || !q.data) return <ErrorState onRetry={() => q.refetch()} />;
  const p = q.data;
  const weekly = p.weekly ?? [];
  const total = weekly.reduce((a, d) => a + d.minutes, 0);
  const data = weekly.map((d) => ({ label: dayLabel(d.day, lang), minutes: d.minutes }));
  const pct = p.lessonsTotal ? Math.round((p.lessonsCompleted / p.lessonsTotal) * 100) : 0;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight">{t("m.resultsTitle")}</h1>
        <p className="mt-1 text-[14px] text-muted-foreground">{t("m.resultsSub")}</p>
      </div>
      <AidosSay mood={p.lessonsCompleted > 0 ? "proud" : "hi"} line={p.lessonsCompleted > 0 ? AIDOS_LINES.results : AIDOS_LINES.noProgress} size={88} />

      <section className="card-ink flex items-center gap-4 rounded-3xl p-5">
        <ProgressRing value={pct} size={96} stroke={9} label={String(p.level)} sub={`${pct}%`} tone="invert" />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">{t("m.level")}</p>
          <p className="text-[24px] font-bold leading-tight">{p.level} <span className="text-[15px] font-medium opacity-80">→ {nextLevel(String(p.level))}</span></p>
          <p className="mt-1 text-[14px] opacity-80">{t("m.lessonsOf", { done: p.lessonsCompleted, total: p.lessonsTotal })}</p>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <div className="card-soft rounded-[24px] p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/25 text-accent-foreground"><Zap className="h-5 w-5" strokeWidth={2.5} /></span>
          <p className="mt-3 text-[28px] font-black leading-none">{formatNumber(p.xp)}</p>
          <p className="mt-1 text-[13px] font-bold text-muted-foreground">{t("m.xpTotal")}</p>
        </div>
        <div className="card-soft rounded-[24px] p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-fox/15 text-fox"><Flame className="h-5 w-5" strokeWidth={2.5} /></span>
          <p className="mt-3 text-[28px] font-black leading-none">{p.streak}</p>
          <p className="mt-1 text-[13px] font-bold text-muted-foreground">{t("m.streakDays")}</p>
        </div>
      </div>

      <WeeklyGoalCard />

      <div className="space-y-2.5">
        {[
          { href: "/app/results/league", icon: Shield, title: t("m2.resultsLeague"), sub: t("league.rowSub"), dark: true },
          { href: "/app/results/friends", icon: UserPlus, title: t("m2.resultsFriends"), sub: t("friends.rowSub"), dark: false },
        ].map((r) => (
          <Link key={r.href} href={r.href} className="card-soft flex min-h-[72px] items-center gap-3.5 rounded-2xl p-3.5 active:bg-secondary">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${r.dark ? "bg-ink text-ink-foreground" : "bg-secondary text-foreground"}`}><r.icon className="h-6 w-6" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-semibold">{r.title}</span>
              <span className="block text-[13px] leading-snug text-muted-foreground">{r.sub}</span>
            </span>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </Link>
        ))}
      </div>

      <section className="card-soft rounded-3xl p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold">{t("m.week")}</h2>
          <span className="rounded-full bg-secondary px-3 py-1 text-[13px] font-semibold">{t("m.totalMin", { n: total })}</span>
        </div>
        {total === 0 ? (
          <EmptyState icon={ChartColumn} title={t("dash.activityEmpty")} className="mt-3 border-0 bg-transparent py-6" />
        ) : (
          <div className="mt-4 h-40" role="img" aria-label={data.map((d) => `${d.label} ${d.minutes}`).join(", ")}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }} barCategoryGap="22%">
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(215 16% 42%)", fontWeight: 500 }} />
                <Bar dataKey="minutes" radius={[8, 8, 0, 0]} maxBarSize={28} minPointSize={4} animationDuration={700}>
                  {data.map((d, i) => <Cell key={i} fill={d.minutes === 0 ? "hsl(38 22% 84%)" : i === data.length - 1 ? "hsl(175 77% 26%)" : "hsl(30 8% 11%)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {p.recentTopics && p.recentTopics.length > 0 && (
        <section>
          <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("m.recentTopics")}</h2>
          <div className="flex flex-wrap gap-2">
            {p.recentTopics.map((tp) => <span key={tp} className="rounded-full border border-border bg-card px-3.5 py-2 text-[14px] capitalize">{tp}</span>)}
          </div>
        </section>
      )}

      <Link href="/app/results/certificate" className="card-soft flex min-h-[72px] items-center gap-3.5 rounded-[24px] p-3.5 active:bg-secondary">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"><Award className="h-6 w-6" strokeWidth={2.4} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold">Сертификат</span>
          <span className="block text-[13px] leading-snug text-muted-foreground">Деңгейді аяқтаған соң Айдос береді</span>
        </span>
        <ChevronRight className="h-5 w-5 text-muted-foreground" />
      </Link>

      <Link href="/app/results/report" className="card-soft flex min-h-[72px] items-center gap-3.5 rounded-2xl p-3.5 active:bg-secondary">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Users className="h-6 w-6" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold">{t("m.parentReport")}</span>
          <span className="block text-[13px] leading-snug text-muted-foreground">{t("m.parentReportSub")}</span>
        </span>
        <ChevronRight className="h-5 w-5 text-muted-foreground" />
      </Link>
    </div>
  );
}
