"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, Play, Volume2, X } from "lucide-react";
import { useI18n } from "@/i18n";
import { speak } from "@/lib/speech";
import type { Exercise, LessonDetail, VocabItem } from "@/lib/types";
import { lessonTitle } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { ActionBar, BigButton } from "@/components/m/ui";
import { Sheet } from "@/components/m/sheet";

const norm = (s: unknown) =>
  String(s ?? "")
    .toLowerCase()
    .trim()
    .replace(/[.!?,]+$/g, "")
    .replace(/\s+/g, " ");

/** Index of the correct option; tolerates `answer` being the option text or its index. */
function correctIndex(ex: Exercise): number {
  const opts = ex.options ?? [];
  if (typeof ex.answer === "number") return ex.answer;
  const byText = opts.findIndex((o) => norm(o) === norm(ex.answer));
  if (byText >= 0) return byText;
  const n = Number(ex.answer);
  return Number.isInteger(n) && n >= 0 && n < opts.length ? n : -1;
}

function answerText(ex: Exercise): string {
  if (typeof ex.answer === "number") return ex.options?.[ex.answer] ?? String(ex.answer);
  if (Array.isArray(ex.answer)) return ex.answer.join(", ");
  return String(ex.answer ?? "");
}

function normPairs(ex: Exercise): { left: string; right: string }[] {
  return (ex.pairs ?? []).map((p) =>
    Array.isArray(p) ? { left: p[0], right: p[1] } : { left: p.left ?? p.en ?? "", right: p.right ?? p.kk ?? "" },
  );
}

export type StepKind = "video" | "vocab" | "choice" | "fill" | "match";
export interface Step {
  kind: StepKind;
  exercise?: Exercise;
  label: string;
}

export function buildSteps(lesson: LessonDetail, t: (k: string, v?: Record<string, string | number>) => string): Step[] {
  const steps: Step[] = [];
  if (lesson.videoUrl) steps.push({ kind: "video", label: t("m.stepVideo") });
  if (lesson.vocabulary.length) steps.push({ kind: "vocab", label: t("m.stepVocab") });
  lesson.exercises.forEach((ex) => {
    const kind = ex.type === "match" ? "match" : ex.type === "fill" ? "fill" : "choice";
    steps.push({ kind, exercise: ex, label: t(kind === "match" ? "m.stepMatch" : kind === "fill" ? "m.stepFill" : "m.stepChoice") });
  });
  return steps;
}

/* --------------------------------------------------------------- feedback */
function FeedbackSheet({
  open, ok, explain, onNext, onRetry, last,
}: { open: boolean; ok: boolean; explain?: string; onNext: () => void; onRetry?: () => void; last: boolean }) {
  const { t } = useI18n();
  return (
    <Sheet open={open} dismissible={false} label={ok ? t("common.correct") : t("common.incorrect")} className={ok ? "bg-success-soft" : "bg-[hsl(0_80%_96%)]"}>
      <div className="flex items-center gap-3">
        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full text-white", ok ? "bg-success" : "bg-destructive")}>
          {ok ? <Check className="h-6 w-6" strokeWidth={3} /> : <X className="h-6 w-6" strokeWidth={3} />}
        </span>
        <p className={cn("text-[20px] font-bold", ok ? "text-success" : "text-destructive")}>{t(ok ? "common.correct" : "common.incorrect")}</p>
      </div>
      {explain && <p className="mt-3 text-[15px] leading-relaxed text-foreground/80">{explain}</p>}
      <div className="mt-5 flex gap-2.5">
        {!ok && onRetry && <BigButton tone="light" onClick={onRetry} className="flex-1">{t("m.retry")}</BigButton>}
        <BigButton tone={ok ? "primary" : "danger"} onClick={onNext} autoFocus className="flex-[1.6]">
          {t(last ? "common.finish" : "m.continue")}
        </BigButton>
      </div>
    </Sheet>
  );
}

function useExplain(ex: Exercise, ok: boolean) {
  const { t } = useI18n();
  if (ex.explanationKk) return ex.explanationKk;
  return ok ? t("lesson.correctExplain") : t("lesson.incorrectExplain", { answer: answerText(ex) });
}

interface StepProps {
  exercise: Exercise;
  onDone: (correct: boolean) => void;
  last: boolean;
}

/* ----------------------------------------------------------------- choice */
function Choice({ exercise, onDone, last }: StepProps) {
  const { t } = useI18n();
  const [picked, setPicked] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = correctIndex(exercise);
  const ok = picked === correct;
  const explain = useExplain(exercise, ok);
  return (
    <>
      <div className="px-5 pb-40 pt-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-primary">{t("m.stepChoice")}</p>
        <h2 className="mt-2 text-[26px] font-black leading-snug tracking-tight">{exercise.promptKk || exercise.prompt}</h2>
        {exercise.promptKk && exercise.prompt !== exercise.promptKk && <p className="mt-1.5 text-[15px] text-muted-foreground">{exercise.prompt}</p>}
        <div className="mt-6 space-y-3" role="radiogroup">
          {(exercise.options ?? []).map((opt, i) => {
            const state = !checked ? (picked === i ? "picked" : "idle") : i === correct ? "correct" : i === picked ? "wrong" : "muted";
            return (
              <motion.button
                key={opt}
                type="button"
                role="radio"
                aria-checked={picked === i}
                disabled={checked}
                onClick={() => setPicked(i)}
                animate={state === "wrong" ? { x: [0, -6, 6, -3, 0] } : { x: 0 }}
                className={cn(
                  "flex min-h-[64px] w-full items-center gap-3 rounded-[20px] border-2 border-b-4 px-4 py-3 text-left text-[18px] font-extrabold transition-colors",
                  state === "idle" && "border-border bg-card",
                  state === "picked" && "border-primary bg-primary-soft text-primary",
                  state === "correct" && "border-success bg-success-soft text-success",
                  state === "wrong" && "border-destructive bg-destructive/10 text-destructive",
                  state === "muted" && "border-border bg-card opacity-50",
                )}
              >
                <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-[13px] font-bold", state === "picked" ? "border-primary bg-primary text-primary-foreground" : "border-current opacity-80")}>{String.fromCharCode(65 + i)}</span>
                {opt}
              </motion.button>
            );
          })}
        </div>
      </div>
      <ActionBar><BigButton disabled={picked === null || checked} onClick={() => setChecked(true)}>{t("common.check")}</BigButton></ActionBar>
      <FeedbackSheet open={checked} ok={ok} explain={explain} last={last} onNext={() => onDone(ok)} />
    </>
  );
}

/* ------------------------------------------------------------------- fill */
function Fill({ exercise, onDone, last }: StepProps) {
  const { t } = useI18n();
  const hasOptions = !!exercise.options?.length;
  const [picked, setPicked] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState(false);
  const correct = correctIndex(exercise);
  const given = hasOptions ? (picked !== null ? exercise.options![picked] : "") : typed;
  const ok = hasOptions ? picked === correct : norm(typed) === norm(answerText(exercise));
  const explain = useExplain(exercise, ok);
  const blank = exercise.prompt.includes("___");
  const [before, after] = blank ? exercise.prompt.split("___") : [exercise.prompt, ""];
  return (
    <>
      <div className="px-5 pb-40 pt-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-primary">{t("m.stepFill")}</p>
        {exercise.promptKk && <p className="mt-2 text-[15px] leading-snug text-muted-foreground">{exercise.promptKk}</p>}
        <div className="card-soft mt-4 rounded-3xl p-5">
          <p className="text-[24px] font-semibold leading-relaxed">
            {before}
            {blank && (
              <span className={cn("mx-1 inline-block min-w-[84px] border-b-[3px] px-2 text-center", !checked && "border-primary/50", checked && ok && "border-success text-success", checked && !ok && "border-destructive text-destructive")}>
                {given || " "}
              </span>
            )}
            {after}
          </p>
        </div>
        {hasOptions ? (
          <div className="mt-5 flex flex-wrap gap-2.5" role="group">
            {exercise.options!.map((opt, i) => (
              <button
                key={opt}
                type="button"
                disabled={checked}
                onClick={() => setPicked(i)}
                className={cn(
                  "min-h-[56px] rounded-[18px] border-2 border-b-4 px-5 text-[18px] font-extrabold transition-colors",
                  picked !== i && !checked && "border-border bg-card",
                  picked === i && !checked && "border-primary bg-primary-soft text-primary",
                  checked && i === correct && "border-success bg-success-soft text-success",
                  checked && picked === i && i !== correct && "border-destructive bg-destructive/10 text-destructive",
                  checked && picked !== i && i !== correct && "border-border bg-card opacity-50",
                )}
              >
                {opt}
              </button>
            ))}
          </div>
        ) : (
          <Input value={typed} disabled={checked} onChange={(e) => setTyped(e.target.value)} placeholder={t("lessonExtra.answerPlaceholder")} aria-label={t("lessonExtra.typeAnswer")} className="mt-5 h-14 rounded-2xl border-2 bg-card px-4 text-[17px]" autoComplete="off" autoCapitalize="off" />
        )}
      </div>
      <ActionBar><BigButton disabled={!given.trim() || checked} onClick={() => setChecked(true)}>{t("common.check")}</BigButton></ActionBar>
      <FeedbackSheet open={checked} ok={ok} explain={explain} last={last} onNext={() => onDone(ok)} />
    </>
  );
}

/* ------------------------------------------------------------------ match */
const PALETTE = ["#6366f1", "#10b981", "#f59e0b", "#0ea5e9", "#f43f5e", "#8b5cf6", "#14b8a6", "#ea580c"];
type Conn = Record<number, { r: number; c: number }>;
interface Path { l: number; d: string; x1: number; y1: number; x2: number; y2: number; color: string }

function Match({ exercise, onDone, last }: StepProps) {
  const { t } = useI18n();
  const pairs = useMemo(() => normPairs(exercise), [exercise]);
  const rightOrder = useMemo(
    () => pairs.map((p, index) => ({ ...p, index })).sort((a, b) => a.right.localeCompare(b.right)),
    [pairs],
  );
  const [conn, setConn] = useState<Conn>({});
  const [selL, setSelL] = useState<number | null>(null);
  const [selR, setSelR] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const lRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const rRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [paths, setPaths] = useState<Path[]>([]);

  const count = Object.keys(conn).length;
  const wrongSet = checked ? new Set(Object.entries(conn).filter(([l, v]) => Number(l) !== v.r).map(([l]) => Number(l))) : new Set<number>();
  const ok = checked && wrongSet.size === 0;

  const connect = (l: number, r: number) => {
    setConn((cur) => {
      const used = new Set(Object.values(cur).map((v) => v.c));
      let c = 0;
      while (used.has(c)) c++;
      return { ...cur, [l]: { r, c } };
    });
    setSelL(null);
    setSelR(null);
  };
  const clickLeft = (i: number) => {
    if (checked) return;
    speak(pairs[i].left);
    if (conn[i]) {
      setConn((cur) => { const n = { ...cur }; delete n[i]; return n; });
      setSelL(i);
      setSelR(null);
    } else if (selR !== null) connect(i, selR);
    else setSelL(selL === i ? null : i);
  };
  const clickRight = (j: number) => {
    if (checked) return;
    const owner = Object.entries(conn).find(([, v]) => v.r === j);
    if (owner) {
      setConn((cur) => { const n = { ...cur }; delete n[Number(owner[0])]; return n; });
      setSelR(j);
      setSelL(null);
    } else if (selL !== null) connect(selL, j);
    else setSelR(selR === j ? null : j);
  };

  const measure = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    const b = box.getBoundingClientRect();
    const out: Path[] = [];
    for (const [ls, v] of Object.entries(conn)) {
      const l = Number(ls);
      const a = lRefs.current[l]?.getBoundingClientRect();
      const z = rRefs.current[v.r]?.getBoundingClientRect();
      if (!a || !z) continue;
      const x1 = a.right - b.left, y1 = a.top + a.height / 2 - b.top;
      const x2 = z.left - b.left, y2 = z.top + z.height / 2 - b.top;
      const mx = (x1 + x2) / 2;
      out.push({ l, d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, x1, y1, x2, y2, color: checked && l !== v.r ? "#dc2626" : PALETTE[v.c % PALETTE.length] });
    }
    setPaths(out);
  }, [conn, checked]);
  useLayoutEffect(() => { measure(); }, [measure]);
  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const leftColor = (i: number) => (conn[i] ? (wrongSet.has(i) ? "#dc2626" : PALETTE[conn[i].c % PALETTE.length]) : null);
  const rightColor = (j: number) => {
    const e = Object.entries(conn).find(([, v]) => v.r === j);
    return e ? (wrongSet.has(Number(e[0])) ? "#dc2626" : PALETTE[e[1].c % PALETTE.length]) : null;
  };
  const itemStyle = (color: string | null, selected: boolean) =>
    color ? { borderColor: color, color, backgroundColor: `${color}1f` } : selected ? { borderColor: "hsl(30 8% 11%)" } : undefined;

  const explain = ok
    ? t("lesson.matchDone")
    : `${t("m.correctPairs")} ${pairs.map((p) => `${p.left} — ${p.right}`).join("; ")}`;

  const reset = () => { setConn({}); setSelL(null); setSelR(null); setChecked(false); };

  return (
    <>
      <div className="px-5 pb-44 pt-5">
        <p className="text-[15px] text-muted-foreground">{exercise.promptKk || t("m.matchTitle")}</p>
        <div className="mt-2 flex justify-end">
          <span className="rounded-full bg-secondary px-3 py-1 text-[13px] font-semibold text-muted-foreground">{t("m.connected", { n: count, total: pairs.length })}</span>
        </div>
        <div ref={boxRef} className="relative mt-2 grid grid-cols-2 gap-x-8 items-start">
          <div className="space-y-3">
            {pairs.map((p, i) => (
              <button
                key={p.left}
                ref={(el) => { lRefs.current[i] = el; }}
                type="button"
                onClick={() => clickLeft(i)}
                style={itemStyle(leftColor(i), selL === i)}
                className="flex min-h-[56px] w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-transparent bg-card px-2 py-2 text-center text-[15px] font-semibold leading-tight shadow-sm"
              >
                <Volume2 className="h-4 w-4 shrink-0 opacity-80" /> <span className="min-w-0 break-words">{p.left}</span>
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {rightOrder.map((p) => (
              <button
                key={p.right}
                ref={(el) => { rRefs.current[p.index] = el; }}
                type="button"
                onClick={() => clickRight(p.index)}
                style={itemStyle(rightColor(p.index), selR === p.index)}
                className="flex min-h-[56px] w-full items-center justify-center rounded-2xl border-2 border-transparent bg-card px-2 py-2 text-center text-[15px] font-semibold leading-tight shadow-sm"
              >
                <span className="min-w-0 break-words">{p.right}</span>
              </button>
            ))}
          </div>
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
            {paths.map((p) => (
              <g key={p.l}>
                <motion.path d={p.d} fill="none" stroke={p.color} strokeWidth={3} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25 }} />
                <circle cx={p.x1} cy={p.y1} r={5} fill="#fff" stroke={p.color} strokeWidth={3} />
                <circle cx={p.x2} cy={p.y2} r={5} fill="#fff" stroke={p.color} strokeWidth={3} />
              </g>
            ))}
          </svg>
        </div>
      </div>
      <ActionBar><BigButton disabled={count < pairs.length || checked} onClick={() => setChecked(true)}>{t("common.check")}</BigButton></ActionBar>
      <FeedbackSheet open={checked} ok={ok} explain={explain} last={last} onRetry={reset} onNext={() => onDone(ok)} />
    </>
  );
}

/* ------------------------------------------------------------------ vocab */
function VocabCard({ item }: { item: VocabItem }) {
  const { t } = useI18n();
  const [flipped, setFlipped] = useState(false);
  return (
    <div className="[perspective:1200px]">
      <motion.div
        role="button"
        tabIndex={0}
        aria-label={`${item.en} — ${item.kk}`}
        onClick={() => { setFlipped((f) => !f); if (!flipped) speak(item.en); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setFlipped((f) => !f); }}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative h-[340px] w-full cursor-pointer [transform-style:preserve-3d]"
      >
        <div className="card-ink absolute inset-0 flex flex-col items-center justify-center rounded-[32px] p-6 text-center [backface-visibility:hidden]">
          <span className="text-6xl">{item.emoji ?? "💬"}</span>
          <p className="mt-6 text-[34px] font-bold leading-tight">{item.en}</p>
          {item.ipa && <p className="mt-1 opacity-80">{item.ipa}</p>}
          <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[13px]"><Volume2 className="h-4 w-4" /> {t("m.tapFlip")}</span>
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[32px] border-2 border-primary/30 bg-primary-soft p-6 text-center [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <p className="text-[32px] font-bold leading-tight text-primary">{item.kk}</p>
          {item.example && <p className="mt-5 text-[16px] leading-snug text-foreground/70">“{item.example}”</p>}
        </div>
      </motion.div>
    </div>
  );
}

function Vocab({ vocab, onDone }: { vocab: VocabItem[]; onDone: () => void }) {
  const { t } = useI18n();
  const [i, setI] = useState(0);
  const lastCard = i === vocab.length - 1;
  return (
    <>
      <div className="px-5 pb-40 pt-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-primary">{t("m.stepVocab")}</p>
        <div className="mt-1 flex items-center justify-between">
          <h2 className="text-[22px] font-bold tracking-tight">{t("m.cardsLeft", { n: `${i + 1} / ${vocab.length}` })}</h2>
          <div className="flex gap-2">
            <button type="button" aria-label={t("m.back")} disabled={i === 0} onClick={() => setI(i - 1)} className="grid h-11 w-11 place-items-center rounded-full border border-border bg-card disabled:opacity-30"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" aria-label={t("m.next")} disabled={lastCard} onClick={() => setI(i + 1)} className="grid h-11 w-11 place-items-center rounded-full border border-border bg-card disabled:opacity-30"><ChevronRight className="h-5 w-5" /></button>
          </div>
        </div>
        <div className="mt-4">
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.2 }}>
              <VocabCard item={vocab[i]} />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-4 flex justify-center gap-1.5">
          {vocab.map((_, k) => <span key={k} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-primary" : "w-2 bg-border")} />)}
        </div>
      </div>
      <ActionBar>
        <BigButton onClick={() => (lastCard ? onDone() : setI(i + 1))}>{lastCard ? t("m.continue") : t("m.next")}</BigButton>
      </ActionBar>
    </>
  );
}

/* ------------------------------------------------------------------ video */
function Video({ lesson, onDone }: { lesson: LessonDetail; onDone: () => void }) {
  const { t, lang } = useI18n();
  const [playing, setPlaying] = useState(false);
  const url = lesson.videoUrl!;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{6,})/);
  return (
    <>
      <div className="px-5 pb-40 pt-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-primary">{t("m.stepVideo")}</p>
        <h2 className="mt-1 text-[22px] font-bold tracking-tight">{lessonTitle(lesson, lang)}</h2>
        <div className="card-ink relative mt-4 aspect-video w-full overflow-hidden rounded-3xl">
          {playing ? (
            yt ? (
              <iframe className="absolute inset-0 h-full w-full" src={`https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1`} title={lessonTitle(lesson, lang)} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
            ) : (
              <video className="absolute inset-0 h-full w-full bg-black" src={url} controls autoPlay playsInline />
            )
          ) : (
            <button type="button" onClick={() => setPlaying(true)} aria-label={t("lesson.play")} className="absolute inset-0 grid place-items-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-accent text-accent-foreground"><Play className="h-7 w-7" fill="currentColor" /></span>
            </button>
          )}
        </div>
      </div>
      <ActionBar><BigButton onClick={onDone}>{t("m.continue")}</BigButton></ActionBar>
    </>
  );
}

/* ------------------------------------------------------------------ router */
export function StepView({ step, lesson, last, onDone }: { step: Step; lesson: LessonDetail; last: boolean; onDone: (correct: boolean | null) => void }) {
  switch (step.kind) {
    case "video": return <Video lesson={lesson} onDone={() => onDone(null)} />;
    case "vocab": return <Vocab vocab={lesson.vocabulary} onDone={() => onDone(null)} />;
    case "match": return <Match exercise={step.exercise!} last={last} onDone={onDone} />;
    case "fill": return <Fill exercise={step.exercise!} last={last} onDone={onDone} />;
    default: return <Choice exercise={step.exercise!} last={last} onDone={onDone} />;
  }
}
