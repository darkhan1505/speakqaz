"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { lessonTitle } from "@/lib/format";
import { queryKeys } from "@/lib/session";
import type { AdminLessonInput, LessonSummary } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ErrorState, Skeleton } from "@/components/states";
import { BigButton } from "@/components/m/ui";
import { Sheet } from "@/components/m/sheet";

interface FormState {
  id: string;
  title: string;
  titleKk: string;
  topic: string;
  level: string;
  order: string;
  durationMin: string;
  videoUrl: string;
  vocabulary: string;
  exercises: string;
}

const SAMPLE_EXERCISES = [
  { type: "choice", prompt: "How do you say «Сәлем» in English?", promptKk: "«Сәлем» ағылшынша қалай?", options: ["Hello", "Goodbye"], answer: "Hello" },
];
const empty: FormState = {
  id: "", title: "", titleKk: "", topic: "", level: "A1", order: "", durationMin: "10", videoUrl: "",
  vocabulary: JSON.stringify([{ en: "Hello", kk: "Сәлем", example: "Hello, I am Aru." }], null, 2),
  exercises: JSON.stringify(SAMPLE_EXERCISES, null, 2),
};
const area = "min-h-[140px] w-full rounded-xl border-2 border-border bg-background p-3 font-mono text-[13px] leading-snug outline-none focus:border-ink";
const inp = "h-12 rounded-xl border-2 border-border bg-background px-3.5 text-[16px] shadow-none focus-visible:border-ink focus-visible:ring-0";

function LessonForm({ lessonId, summary, onClose }: { lessonId: string | null; summary?: LessonSummary; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const isNew = lessonId === null;
  const detail = useQuery({ queryKey: ["admin-lesson", lessonId], queryFn: () => api.lesson(lessonId!), enabled: !isNew });
  const [form, setForm] = useState<FormState | null>(isNew ? empty : null);
  const [errors, setErrors] = useState<string[]>([]);
  if (!isNew && detail.data && !form) {
    const d = detail.data;
    setForm({
      id: String(d.id), title: d.title, titleKk: d.titleKk, topic: d.topic, level: String(d.level),
      order: String(summary?.order ?? ""), durationMin: String(summary?.durationMin ?? 10), videoUrl: d.videoUrl ?? "",
      vocabulary: JSON.stringify(d.vocabulary, null, 2), exercises: JSON.stringify(d.exercises, null, 2),
    });
  }
  const save = useMutation({
    mutationFn: async (f: FormState) => {
      let vocabulary: unknown, exercises: unknown;
      try { vocabulary = JSON.parse(f.vocabulary); exercises = JSON.parse(f.exercises); } catch { throw new ApiError(400, t("admin.jsonInvalid"), { message: [t("admin.jsonInvalid")] }); }
      const body: AdminLessonInput = {
        title: f.title, titleKk: f.titleKk, topic: f.topic, level: f.level, durationMin: Number(f.durationMin),
        videoUrl: f.videoUrl.trim() || null, vocabulary, exercises,
        ...(f.order.trim() ? { order: Number(f.order) } : {}),
      };
      return isNew ? api.adminCreateLesson({ ...body, id: f.id.trim() }) : api.adminUpdateLesson(lessonId!, body);
    },
    onSuccess: () => {
      toast.success(t("admin.saved"));
      qc.invalidateQueries({ queryKey: queryKeys.lessons });
      qc.invalidateQueries({ queryKey: ["admin-lesson", lessonId] });
      qc.invalidateQueries({ queryKey: queryKeys.lesson(lessonId ?? "") });
      onClose();
    },
    onError: (e) => setErrors(e instanceof ApiError && e.status !== 0 ? e.messages : [t("common.errorText")]),
  });

  if (!form) return detail.isError ? <ErrorState onRetry={() => detail.refetch()} /> : <Skeleton className="h-64" />;
  const set = (k: keyof FormState) => (e: { target: { value: string } }) => setForm((f) => (f ? { ...f, [k]: e.target.value } : f));
  const field = (k: keyof FormState, label: string, props: React.ComponentProps<"input"> = {}) => (
    <div className="space-y-1.5"><Label htmlFor={`f-${k}`}>{label}</Label><Input id={`f-${k}`} value={form[k]} onChange={set(k)} className={inp} {...props} /></div>
  );
  return (
    <form onSubmit={(e) => { e.preventDefault(); setErrors([]); save.mutate(form); }} className="space-y-3.5" noValidate>
      {field("id", t("admin.fId"), { disabled: !isNew, autoCapitalize: "off" })}
      {field("title", t("admin.fTitle"))}
      {field("titleKk", t("admin.fTitleKk"))}
      {field("topic", t("admin.fTopic"), { autoCapitalize: "off" })}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="space-y-1.5">
          <Label htmlFor="f-level">{t("admin.fLevel")}</Label>
          <select id="f-level" value={form.level} onChange={set("level")} className={`${inp} w-full`}>{["A1", "A2", "B1", "B2"].map((l) => <option key={l}>{l}</option>)}</select>
        </div>
        {field("order", t("admin.fOrder"), { inputMode: "numeric" })}
        {field("durationMin", t("admin.fDuration"), { inputMode: "numeric" })}
      </div>
      {field("videoUrl", t("admin.fVideo"), { inputMode: "url", autoCapitalize: "off" })}
      <div className="space-y-1.5"><Label htmlFor="f-vocab">{t("admin.fVocab")}</Label><textarea id="f-vocab" spellCheck={false} value={form.vocabulary} onChange={set("vocabulary")} className={area} /></div>
      <div className="space-y-1.5"><Label htmlFor="f-ex">{t("admin.fExercises")}</Label><textarea id="f-ex" spellCheck={false} value={form.exercises} onChange={set("exercises")} className={`${area} min-h-[220px]`} /></div>
      {errors.length > 0 && (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-3.5">
          <p className="text-[13px] font-bold text-destructive">{t("admin.errors")}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-destructive">{errors.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </div>
      )}
      <div className="flex gap-2.5 pt-1">
        <BigButton tone="light" onClick={onClose} className="flex-1">{t("admin.cancel")}</BigButton>
        <BigButton type="submit" tone="ink" disabled={save.isPending} className="flex-[1.5]">{save.isPending && <Loader2 className="h-5 w-5 animate-spin" />} {t("admin.save")}</BigButton>
      </div>
    </form>
  );
}

export function AdminLessons() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: queryKeys.lessons, queryFn: api.lessons });
  const [editing, setEditing] = useState<{ id: string | null; summary?: LessonSummary } | null>(null);
  const [del, setDel] = useState<LessonSummary | null>(null);
  const remove = useMutation({
    mutationFn: (id: string) => api.adminDeleteLesson(id),
    onSuccess: () => { toast.success(t("admin.deleted")); qc.invalidateQueries({ queryKey: queryKeys.lessons }); },
    onError: (e) => toast.error(e instanceof ApiError && e.status !== 0 ? e.message : t("common.errorText")),
  });
  const sorted = [...(list.data ?? [])].sort((a, b) => a.order - b.order);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-muted-foreground">{t("admin.lessonsCount", { n: sorted.length })}</p>
        <button type="button" onClick={() => setEditing({ id: null })} className="flex h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-ink-foreground active:scale-[0.98]"><Plus className="h-4 w-4" /> {t("admin.lessonNew")}</button>
      </div>
      {list.isLoading && <Skeleton className="h-48" />}
      {list.isError && <ErrorState onRetry={() => list.refetch()} />}
      <ul className="space-y-2">
        {sorted.map((l) => (
          <li key={l.id} className="card-soft flex min-h-[64px] items-center gap-2.5 rounded-2xl py-2 pl-3.5 pr-1.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary text-[12.5px] font-bold">{l.order}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{lessonTitle(l, lang)}</span>
              <span className="block truncate text-[12px] text-muted-foreground">{l.level} · {l.id}</span>
            </span>
            <button type="button" aria-label={t("admin.edit")} onClick={() => setEditing({ id: String(l.id), summary: l })} className="grid h-11 w-11 place-items-center rounded-full active:bg-secondary"><Pencil className="h-[18px] w-[18px]" /></button>
            <button type="button" aria-label={t("admin.delete")} onClick={() => setDel(l)} className="grid h-11 w-11 place-items-center rounded-full text-destructive active:bg-destructive/10"><Trash2 className="h-[18px] w-[18px]" /></button>
          </li>
        ))}
      </ul>
      <Sheet open={!!editing} onClose={() => setEditing(null)} label={t("admin.lessonNew")} className="max-h-[92dvh]">
        {editing && <LessonForm key={editing.id ?? "new"} lessonId={editing.id} summary={editing.summary} onClose={() => setEditing(null)} />}
      </Sheet>
      <AlertDialog open={!!del} onOpenChange={(o) => !o && setDel(null)}>
        <AlertDialogContent className="w-[calc(100%-2.5rem)] max-w-[420px] rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.deleteConfirm")}</AlertDialogTitle>
            <AlertDialogDescription>{del ? lessonTitle(del, lang) : ""} — {t("admin.deleteNote")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="h-12 rounded-full">{t("admin.cancel")}</AlertDialogCancel>
            <AlertDialogAction className="h-12 rounded-full bg-destructive text-destructive-foreground" onClick={() => del && remove.mutate(String(del.id))}>{t("admin.delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
