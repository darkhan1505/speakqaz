"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Check, CircleCheck, Clock, Languages, Layers, Link2, ListChecks, Lock, PencilLine, Play, Target, Video, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { lessonTitle, nextLessonAfter } from "@/lib/format";
import { queryKeys } from "@/lib/session";
import { Sheet } from "@/components/m/sheet";
import type { LessonDetail } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";
import { buildSteps, StepView, type Step, type StepKind } from "@/components/app/exercises";
import { AidosFull } from "@/components/aidos";
import { AIDOS_LINES } from "@/lib/aidos";
import { ActionBar, BigButton, Segments, SubHeader, bigButtonClass } from "@/components/m/ui";

const stepIcon: Record<StepKind, typeof Layers> = { video: Video, vocab: Layers, choice: ListChecks, fill: PencilLine, match: Link2 };

function Complete({ lesson, results, id }: { lesson: LessonDetail; results: boolean[]; id: string }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const total = results.length;
  const correct = results.filter(Boolean).length;
  const accuracy = total ? Math.round((correct / total) * 100) : 100;

  const complete = useMutation({
    mutationFn: () => api.completeLesson(id, accuracy),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.me });
      qc.invalidateQueries({ queryKey: queryKeys.lessons });
      qc.invalidateQueries({ queryKey: queryKeys.progress });
      qc.invalidateQueries({ queryKey: queryKeys.report });
      if (res.levelUp) toast.success(typeof res.levelUp === "string" ? `${t("common.level")}: ${res.levelUp}` : t("common.level") + " ↑");
      import("canvas-confetti").then(({ default: confetti }) =>
        confetti({ particleCount: 130, spread: 80, startVelocity: 40, origin: { y: 0.55 }, colors: ["#0F766E", "#F59E0B", "#1c1917", "#EFEAE0"], disableForReducedMotion: true }),
      );
    },
  });
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    complete.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lessons = useQuery({ queryKey: queryKeys.lessons, queryFn: api.lessons });
  const next = lessons.data ? nextLessonAfter(lessons.data, id) : null;
  const nextOpen = next && (!next.locked || complete.isSuccess) ? next : null;

  const stats = [
    { icon: Zap, label: t("lesson.earned"), value: complete.data ? (complete.data.queued ? "—" : `+${complete.data.xpGained}`) : "…" },
    { icon: Target, label: t("lesson.accuracy"), value: `${accuracy}%` },
    { icon: Clock, label: t("lesson.timeSpent"), value: `${lesson.durationMin ?? "–"} ${t("common.minutes")}` },
    { icon: Languages, label: t("lesson.newWords"), value: lesson.vocabulary.length },
  ];
  return (
    <div className="flex min-h-dvh flex-col px-5 pb-32 pt-[max(3rem,env(safe-area-inset-top))] text-center">
      <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 14 }}>
        <AidosFull mood="proud" title="Айдос" className="mx-auto h-[270px] w-auto" />
      </motion.div>
      <h1 className="mt-2 text-[30px] font-black tracking-tight">{t("lesson.completeTitle")}</h1>
      <div className="mx-auto mt-3 max-w-[320px] rounded-[22px] border border-border bg-card px-4 py-3 text-left shadow-soft">
        <p className="text-[17px] font-extrabold leading-snug">{AIDOS_LINES.lessonDone.kk}</p>
      </div>
      <p className="mt-3 text-[15px] font-semibold text-muted-foreground">{t("lesson.completeSub")}</p>
      {complete.data?.queued && <p role="status" className="mt-3 text-[13px] font-medium text-muted-foreground">{t("offline.queued", { n: 1 })}</p>}
      {complete.isError && (
        <p role="alert" className="mt-3 text-[13px] text-destructive">
          {t("common.errorText")} <button type="button" className="font-semibold underline" onClick={() => complete.mutate()}>{t("common.retry")}</button>
        </p>
      )}
      <div className="mt-7 grid grid-cols-2 gap-3 text-left">
        {stats.map((s) => (
          <div key={s.label} className="card-soft rounded-[24px] p-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary"><s.icon className="h-5 w-5" strokeWidth={2.5} /></span>
            <p className="mt-3 text-[24px] font-black">{s.value}</p>
            <p className="text-[12px] text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>
      <ActionBar className="space-y-2.5">
        {nextOpen && (
          <Link href={`/app/lesson/${nextOpen.id}`} className={bigButtonClass("ink")}>
            {t("lesson.nextLesson")} <ArrowRight className="h-5 w-5" strokeWidth={3} />
          </Link>
        )}
        <Link href="/app" className={cn(bigButtonClass(nextOpen ? "light" : "ink"))}>
          {t("lesson.toDashboard")}
        </Link>
      </ActionBar>
    </div>
  );
}

function Overview({ lesson, steps, done, onStart }: { lesson: LessonDetail; steps: Step[]; done: number; onStart: () => void }) {
  const { t, lang } = useI18n();
  const current = steps[Math.min(done, steps.length - 1)];
  const Icon = stepIcon[current.kind];
  return (
    <>
      <SubHeader title={lessonTitle(lesson, lang)} href="/app/learn" />
      <div className="space-y-4 px-5 pb-32 pt-5">
        <section className="card-ink rounded-3xl p-5">
          <Segments total={steps.length} done={done} />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider opacity-80">{t("m.now")}</p>
          <div className="mt-2 flex items-center gap-3.5">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-card text-foreground"><Icon className="h-7 w-7" /></span>
            <div className="min-w-0">
              <p className="text-[12px] opacity-80">{lesson.level} · {t("m.min", { n: lesson.durationMin ?? 0 })}</p>
              <p className="truncate text-[19px] font-semibold">{current.label}</p>
              <p className="text-[13px] opacity-80">{t("m.stepCount", { done, total: steps.length })}</p>
            </div>
          </div>
          <button type="button" onClick={onStart} className={`${bigButtonClass("ink")} mt-4`}>
            <Play className="h-4 w-4" fill="currentColor" /> {done > 0 ? t("m.resume") : t("m.begin")}
          </button>
        </section>

        <section className="card-soft rounded-3xl p-4">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{lesson.level}</p>
              <h2 className="truncate text-[17px] font-semibold">{t("m.steps")}</h2>
            </div>
            <span className="text-[14px] font-semibold text-muted-foreground">{t("m.stepCount", { done, total: steps.length })}</span>
          </div>
          <ol className="relative mt-4">
            <span className="absolute bottom-5 left-[15px] top-5 w-px bg-border" aria-hidden="true" />
            {steps.map((s, i) => {
              const SI = stepIcon[s.kind];
              const isDone = i < done;
              const isNow = i === done;
              return (
                <li key={i} className={cn("relative flex min-h-[52px] items-center gap-3 py-1.5", !isDone && !isNow && "opacity-45")}>
                  <span className={cn("relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full", isDone ? "bg-primary text-primary-foreground" : isNow ? "bg-accent text-accent-foreground" : "border border-border bg-card text-muted-foreground")}>
                    {isDone ? <Check className="h-4 w-4" strokeWidth={3} /> : isNow ? <span className="h-2.5 w-2.5 rounded-full bg-current" /> : <Lock className="h-3.5 w-3.5" />}
                  </span>
                  <SI className="h-5 w-5 shrink-0 text-muted-foreground" />
                  <span className={cn("min-w-0 flex-1 truncate text-[15px]", isNow ? "font-bold" : "font-medium")}>{s.label}</span>
                  <span className="text-[12px] text-muted-foreground">{s.kind === "vocab" ? t("m.stepWord") : s.kind === "video" ? "" : t("tabs.practice")}</span>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </>
  );
}

export default function LessonPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = useI18n();
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [resumeChoice, setResumeChoice] = useState<"pending" | "chosen">("pending");
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const q = useQuery({ queryKey: queryKeys.lesson(id), queryFn: () => api.lesson(id), retry: false });
  const list = useQuery({ queryKey: queryKeys.lessons, queryFn: api.lessons });
  // GET /lessons/:id has no durationMin; take it from the (cached) lessons list.
  const detail = useMemo(() => {
    if (!q.data) return undefined;
    const dur = list.data?.find((l) => String(l.id) === String(id))?.durationMin;
    return { ...q.data, durationMin: q.data.durationMin ?? dur };
  }, [q.data, list.data, id]);
  const steps = useMemo(() => (detail ? buildSteps(detail, t) : []), [detail, t]);
  const resume = q.data?.resume;
  const canResume = !!resume && resume.stepIndex > 0 && resume.stepIndex < steps.length;

  // Save progress after each step (debounced). Fire-and-forget: an offline failure must never block the lesson.
  useEffect(() => {
    if (resumeChoice === "pending" && canResume) return; // do not overwrite a saved resume point before the user chose
    if (done === 0 || steps.length === 0 || done >= steps.length) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      api.saveLessonProgress(id, { stepIndex: done, answers: { results } }).catch(() => {});
    }, 400);
  }, [done, results, id, steps.length, resumeChoice, canResume]);

  if (q.isLoading)
    return (
      <div className="space-y-4 px-5 pt-20" aria-busy="true">
        <Skeleton className="h-40" />
        <Skeleton className="h-64" />
      </div>
    );
  if (q.isError || !q.data) {
    const notFound = q.error instanceof ApiError && (q.error.status === 404 || q.error.status === 403);
    return (
      <div className="px-5 pt-20">
        {notFound ? (
          <EmptyState icon={BookOpen} title={t("lesson.notFound")} action={<Link href="/app/learn" className="rounded-full bg-accent px-5 py-3 text-sm font-extrabold text-accent-foreground">{t("lesson.back")}</Link>} />
        ) : (
          <ErrorState onRetry={() => q.refetch()} />
        )}
      </div>
    );
  }
  const lesson = detail!;
  if (steps.length === 0) return <div className="px-5 pt-20"><EmptyState icon={CircleCheck} title={t("common.emptyTitle")} text={t("common.emptyText")} /></div>;
  if (done >= steps.length) return <Complete lesson={lesson} results={results} id={id} />;

  if (!running)
    return (
      <>
        <Overview lesson={lesson} steps={steps} done={done} onStart={() => setRunning(true)} />
        <Sheet open={canResume && resumeChoice === "pending" && done === 0} dismissible={false} label={t("resume.title")}>
          <h2 className="text-[22px] font-black tracking-tight">{t("resume.title")}</h2>
          <p className="mt-1 text-[15px] text-muted-foreground">{t("resume.text", { n: (resume?.stepIndex ?? 0) + 1 })}</p>
          <div className="mt-5 space-y-2.5">
            <BigButton
              tone="ink"
              onClick={() => {
                const a = resume?.answers as { results?: unknown } | null | undefined;
                setResults(Array.isArray(a?.results) ? (a!.results as boolean[]) : []);
                setDone(resume?.stepIndex ?? 0);
                setResumeChoice("chosen");
              }}
            >
              {t("resume.continue")}
            </BigButton>
            <BigButton
              tone="light"
              onClick={() => {
                setResumeChoice("chosen");
                api.saveLessonProgress(id, { stepIndex: 0, answers: { results: [] } }).catch(() => {});
              }}
            >
              {t("resume.restart")}
            </BigButton>
          </div>
        </Sheet>
      </>
    );

  const step = steps[done];
  return (
    <div>
      <header className="sticky top-0 z-30 border-b border-border/50 bg-background/90 pt-safe backdrop-blur-xl">
        <div className="flex h-14 items-center gap-1 px-2">
          <button type="button" aria-label={t("m.exit")} onClick={() => setRunning(false)} className="grid h-11 w-11 place-items-center rounded-full active:bg-secondary"><X className="h-5 w-5" /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{step.label}</p>
          </div>
          <span className="pr-3 text-[13px] font-semibold text-muted-foreground">{done + 1} / {steps.length}</span>
        </div>
        <div className="mx-4 mb-2 h-2.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${(done / steps.length) * 100}%` }} /></div>
      </header>
      <motion.div key={done} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
        <StepView
          step={step}
          lesson={lesson}
          last={done === steps.length - 1}
          onDone={(correct) => {
            if (correct !== null) setResults((r) => [...r, correct]);
            setDone((d) => d + 1);
          }}
        />
      </motion.div>
      <span className="sr-only">{lessonTitle(lesson, lang)}</span>
    </div>
  );
}
