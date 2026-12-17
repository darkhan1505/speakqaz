"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, BookCheck, Flame, Mic, Zap } from "lucide-react";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { formatNumber, lessonTitle, withStatus } from "@/lib/format";
import { queryKeys, useMe } from "@/lib/session";
import { currentLevel, levelStats } from "@/lib/level";
import { ProgressRing } from "@/components/progress-ring";
import { AidosBadge, AidosFull } from "@/components/aidos";
import { AIDOS_LINES } from "@/lib/aidos";
import { bigButtonClass } from "@/components/m/ui";
import { ErrorState, Skeleton } from "@/components/states";
import { WeeklyGoalCard } from "@/components/app/goal";

export default function HomePage() {
  const { t, lang } = useI18n();
  const me = useMe();
  const progress = useQuery({ queryKey: queryKeys.progress, queryFn: api.progress });
  const lessons = useQuery({ queryKey: queryKeys.lessons, queryFn: api.lessons });

  if (me.isLoading || progress.isLoading || lessons.isLoading)
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-16 w-48" />
        <Skeleton className="h-24" />
        <Skeleton className="h-52" />
      </div>
    );
  if (!me.data || !progress.data || !lessons.data)
    return <ErrorState onRetry={() => { me.refetch(); progress.refetch(); lessons.refetch(); }} />;

  const p = progress.data;
  const list = withStatus(lessons.data);
  const current = list.find((l) => l.status === "current") ?? list.find((l) => l.status === "open");
  // level, counts and ring all come from the same source as the certificate page
  const lvl = currentLevel(levelStats(lessons.data));
  const pct = lvl.total ? Math.round((lvl.done / lvl.total) * 100) : 0;

  const tiles = [
    { v: String(p.streak), l: t("m.streakDays"), icon: Flame, tint: "bg-fox/15 text-fox" },
    { v: formatNumber(p.xp), l: t("m.xpTotal"), icon: Zap, tint: "bg-accent/25 text-accent-foreground" },
    { v: String(p.lessonsCompleted), l: t("m.lessonsDone"), icon: BookCheck, tint: "bg-primary-soft text-primary" },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-muted-foreground">{t("m.hello")}</p>
          <h1 className="truncate text-[30px] font-black leading-tight tracking-tight">{me.data.name}!</h1>
        </div>
      </div>
      <section className="flex items-start gap-1">
        <AidosFull mood="hi" title="Айдос" className="h-[216px] w-auto" />
        <div className="relative mt-3 min-w-0 flex-1 rounded-[22px] rounded-tl-md border border-border bg-card px-4 py-3 shadow-soft">
          <span className="absolute -left-[7px] top-5 h-3.5 w-3.5 rotate-45 border-b border-l border-border bg-card" aria-hidden="true" />
          <p className="relative text-[17px] font-extrabold leading-snug">{(p.lessonsCompleted > 0 ? AIDOS_LINES.welcomeBack : AIDOS_LINES.hi).kk}</p>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-2.5">
        {tiles.map((s) => (
          <div key={s.l} className="card-soft rounded-[20px] p-3">
            <span className={`grid h-8 w-8 place-items-center rounded-xl ${s.tint}`}><s.icon className="h-[18px] w-[18px]" strokeWidth={2.5} /></span>
            <p className="mt-2 text-[24px] font-black leading-none">{s.v}</p>
            <p className="mt-1 text-[12px] font-bold leading-tight text-muted-foreground">{s.l}</p>
          </div>
        ))}
      </div>

      <section className="card-ink rounded-[32px] p-5 shadow-lift">
        <div className="flex items-center gap-4">
          <ProgressRing value={pct} size={84} stroke={9} label={`${pct}%`} tone="invert" />
          <div className="min-w-0">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.08em] text-[hsl(42_100%_68%)]">{t("m.levelCaption", { level: lvl.level })}</p>
            <h2 className="mt-0.5 text-[21px] font-black leading-snug">{t("m.courseTitle", { level: lvl.level })}</h2>
            <p className="mt-0.5 text-[14px] font-bold opacity-80">{t("m.lessonsOf", { done: lvl.done, total: lvl.total })}</p>
          </div>
        </div>
        {current ? (
          <>
            <p className="mt-5 truncate rounded-2xl bg-white/10 px-4 py-2.5 text-[14px] font-bold">{t("m.now")}: {lessonTitle(current, lang)}</p>
            <Link href={`/app/lesson/${current.id}`} className={`${bigButtonClass("ink")} mt-3`}>
              {p.lessonsCompleted > 0 ? t("m.resume") : t("m.begin")} <ArrowRight className="h-5 w-5" strokeWidth={3} />
            </Link>
          </>
        ) : (
          <p className="mt-4 text-[14px] opacity-80">{t("m.allDone")}</p>
        )}
      </section>

      <Link href="/app/speak" className="flex items-center gap-4 rounded-[28px] border border-accent/40 bg-accent-soft p-4 shadow-soft active:brightness-95">
        <AidosBadge size={56} mood="happy" />
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-black">{t("m.aidosTitle")}</span>
          <span className="mt-0.5 block text-[14px] font-semibold leading-snug text-foreground/75">{t("m.aidosText")}</span>
        </span>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Mic className="h-5 w-5" /></span>
      </Link>

      <WeeklyGoalCard />
    </motion.div>
  );
}
