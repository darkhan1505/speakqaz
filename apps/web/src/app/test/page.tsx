"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Clock, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { lessonTitle } from "@/lib/format";
import { queryKeys, useRequireAuth } from "@/lib/session";
import type { TestResult } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ProgressRing } from "@/components/progress-ring";
import { ErrorState, Skeleton, Spinner } from "@/components/states";
import { ActionBar, BigButton, SubHeader } from "@/components/m/ui";

function Result({ result, total, onRetake }: { result: TestResult; total: number; onRetake: () => void }) {
  const { t, lang } = useI18n();
  const lessons = useQuery({ queryKey: queryKeys.lessons, queryFn: api.lessons, enabled: result.recommendedLessonId != null, retry: false });
  const rec = lessons.data?.find((l) => String(l.id) === String(result.recommendedLessonId));
  // `score` may arrive as a correct-answer count or as a percentage.
  const count = result.score > total ? Math.round((result.score / 100) * total) : result.score;
  const pct = Math.round((count / total) * 100);
  const levelKey = `test.levels.${result.level}`;
  const hasLevelText = ["A1", "A2", "B1", "B2"].includes(String(result.level));
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="px-5 pb-48 pt-8 text-center">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-primary">{t("test.resultTitle")}</p>
      <div className="mt-5 flex justify-center">
        <div className="card-ink grid h-[190px] w-[190px] place-items-center rounded-full">
          <ProgressRing value={pct} size={160} stroke={12} label={String(result.level)} sub={`${count} / ${total}`} tone="invert" />
        </div>
      </div>
      {hasLevelText && (
        <>
          <h2 className="mt-6 text-[24px] font-bold tracking-tight">{t(`${levelKey}.name`)}</h2>
          <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-muted-foreground">{t(`${levelKey}.text`)}</p>
        </>
      )}
      {rec && (
        <div className="card-soft mt-6 rounded-2xl p-4 text-left">
          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"><Sparkles className="h-3.5 w-3.5 text-accent" /> {t("test.recommended")}</p>
          <p className="mt-1 text-[17px] font-semibold">{lessonTitle(rec, lang)}</p>
          <p className="text-[13px] text-muted-foreground">{rec.level} · {rec.durationMin} {t("common.minutes")}</p>
        </div>
      )}
      <ActionBar className="space-y-2.5">
        <Link href={result.recommendedLessonId != null ? `/app/lesson/${result.recommendedLessonId}` : "/app"} className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-ink text-[16px] font-semibold text-ink-foreground">
          {t("test.startLearning")} <ArrowRight className="h-4 w-4" />
        </Link>
        <BigButton tone="light" onClick={onRetake}><RotateCcw className="h-4 w-4" /> {t("test.retake")}</BigButton>
      </ActionBar>
    </motion.div>
  );
}

export default function TestPage() {
  const { t } = useI18n();
  const router = useRouter();
  const ready = useRequireAuth();
  const qc = useQueryClient();
  const [phase, setPhase] = useState<"intro" | "quiz" | "result">("intro");
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ questionId: string | number; answer: string }[]>([]);
  const [result, setResult] = useState<TestResult | null>(null);

  const questions = useQuery({ queryKey: ["test-questions"], queryFn: api.testQuestions, enabled: ready && phase !== "intro", staleTime: Infinity });
  const submit = useMutation({
    mutationFn: api.submitTest,
    onSuccess: (res) => {
      setResult(res);
      setPhase("result");
      qc.invalidateQueries({ queryKey: queryKeys.me });
      qc.invalidateQueries({ queryKey: queryKeys.progress });
    },
  });
  const list = questions.data ?? [];
  const reset = () => {
    setIndex(0); setPicked(null); setAnswers([]); setResult(null); submit.reset(); setPhase("quiz");
  };
  const next = () => {
    if (picked === null || !list[index]) return;
    const all = [...answers, { questionId: list[index].id, answer: picked }];
    setAnswers(all);
    setPicked(null);
    if (index + 1 === list.length) submit.mutate(all);
    else setIndex(index + 1);
  };

  if (!ready) return <Spinner />;
  const q = list[index];

  return (
    <div className="min-h-dvh narrow-page">
      <SubHeader title={t("test.title")} onBack={() => (phase === "quiz" && index > 0 ? setIndex(index - 1) : router.push("/app/practice"))} />
      {phase === "intro" && (
        <div className="px-5 pb-40 pt-10 text-center">
          <span className="card-ink mx-auto grid h-24 w-24 place-items-center rounded-full"><Sparkles className="h-10 w-10" /></span>
          <h1 className="mt-6 text-[28px] font-bold leading-tight tracking-tight">{t("test.startTitle")}</h1>
          <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-muted-foreground">{t("test.startText")}</p>
          <p className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-[13px] font-medium text-muted-foreground"><Clock className="h-4 w-4" /> {t("test.subtitle")}</p>
          <ActionBar><BigButton onClick={() => setPhase("quiz")}>{t("test.startBtn")}</BigButton></ActionBar>
        </div>
      )}

      {phase === "quiz" && (
        <div className="px-5 pb-40 pt-5">
          {questions.isLoading && <Skeleton className="h-96" />}
          {questions.isError && <ErrorState onRetry={() => questions.refetch()} />}
          {submit.isError && <ErrorState onRetry={() => submit.mutate(answers)} />}
          {q && !submit.isError && (
            <motion.div key={q.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
              <div className="flex items-center justify-between text-[13px] font-medium text-muted-foreground">
                <span>{t("test.questionOf", { n: index + 1, total: list.length })}</span>
                <span>{Math.round(((index + 1) / list.length) * 100)}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-ink transition-all" style={{ width: `${((index + 1) / list.length) * 100}%` }} /></div>
              <h2 className="mt-6 text-[22px] font-bold leading-snug tracking-tight">{q.prompt}</h2>
              <div className="mt-5 space-y-3" role="radiogroup" aria-label={q.prompt}>
                {q.options.map((opt, i) => (
                  <button key={opt} type="button" role="radio" aria-checked={picked === opt} onClick={() => setPicked(opt)}
                    className={cn("flex min-h-[60px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[17px] font-medium transition-colors", picked === opt ? "border-ink bg-card" : "border-border bg-card")}>
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-[13px] font-bold", picked === opt ? "border-ink bg-ink text-ink-foreground" : "border-border text-muted-foreground")}>{String.fromCharCode(65 + i)}</span>
                    {opt}
                  </button>
                ))}
              </div>
              <ActionBar>
                <BigButton onClick={next} disabled={picked === null || submit.isPending}>
                  {submit.isPending && <Loader2 className="h-5 w-5 animate-spin" />}
                  {submit.isPending ? t("test.scoring") : index + 1 === list.length ? t("common.finish") : t("common.next")}
                </BigButton>
              </ActionBar>
            </motion.div>
          )}
        </div>
      )}
      {phase === "result" && result && <Result result={result} total={list.length || answers.length} onRetake={reset} />}
    </div>
  );
}
