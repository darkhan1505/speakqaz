"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Pencil, Target } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { dayLabel } from "@/lib/format";
import { queryKeys, useMe } from "@/lib/session";
import { storage } from "@/lib/storage";
import type { User } from "@/lib/types";
import { Slider } from "@/components/ui/slider";
import { Bar, BigButton } from "@/components/m/ui";
import { Sheet } from "@/components/m/sheet";

export const DEFAULT_WEEKLY_GOAL = 60;

export function useSetGoal() {
  const { t } = useI18n();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (min: number) => api.setGoal(min),
    onSuccess: (_res, min) => {
      qc.setQueryData<User>(queryKeys.me, (u) => (u ? { ...u, weeklyGoalMin: min } : u));
      storage.setGoal(Math.min(30, Math.max(5, Math.round(min / 7 / 5) * 5))); // keep the local daily reminder roughly in step
      toast.success(t("goal.saved"));
    },
    onError: () => toast.error(t("common.errorText")),
  });
}

export function GoalSlider({ value, onChange, onCommit }: { value: number; onChange: (v: number) => void; onCommit: (v: number) => void }) {
  const { t } = useI18n();
  return <Slider value={[value]} onValueChange={([v]) => onChange(v)} onValueCommit={([v]) => onCommit(v)} min={5} max={600} step={5} className="touch-none py-2" aria-label={t("goal.weeklyMin")} />;
}

/** Weekly goal progress (minutes from GET /progress) with an edit sheet wired to PUT /me/goal. */
export function WeeklyGoalCard({ editable = true }: { editable?: boolean }) {
  const { t, lang } = useI18n();
  const me = useMe();
  const progress = useQuery({ queryKey: queryKeys.progress, queryFn: api.progress });
  const setGoal = useSetGoal();
  const [open, setOpen] = useState(false);
  const goal = me.data?.weeklyGoalMin ?? DEFAULT_WEEKLY_GOAL;
  const [draft, setDraft] = useState(goal);
  const done = progress.data?.weekly?.reduce((a, d) => a + d.minutes, 0) ?? 0;
  const pct = goal ? (done / goal) * 100 : 0;
  return (
    <section className="card-soft rounded-[28px] p-5">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-[17px] font-black"><span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-soft text-primary"><Target className="h-5 w-5" strokeWidth={2.5} /></span> {t("goal.weeklyTitle")}</p>
        <span className="text-[14px] font-extrabold text-primary">{t("goal.progress", { done, goal })}</span>
      </div>
      <Bar value={pct} tone="primary" className="mt-4 h-3" />
      {!!progress.data?.weekly?.length && (
        <div className="mt-4 flex justify-between">
          {progress.data.weekly.map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className={`grid h-9 w-9 place-items-center rounded-full text-[13px] font-extrabold ${d.minutes > 0 ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"}`}>{d.minutes > 0 ? <Check className="h-4 w-4" strokeWidth={3.5} /> : ""}</span>
              <span className="text-[11.5px] font-bold text-muted-foreground">{dayLabel(d.day, lang)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center justify-between">
        <p className="text-[14px] font-semibold text-muted-foreground">{done >= goal ? t("goal.reached") : t("m2.goalLeftWeek", { n: goal - done })}</p>
        {editable && (
          <button type="button" onClick={() => { setDraft(goal); setOpen(true); }} aria-label={t("profile.edit")} className="-mr-2 grid h-11 w-11 place-items-center rounded-full text-muted-foreground active:bg-secondary"><Pencil className="h-4 w-4" /></button>
        )}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} label={t("goal.weeklyMin")}>
        <h2 className="text-lg font-semibold">{t("goal.weeklyMin")}</h2>
        <p className="mt-3 text-center text-[40px] font-bold leading-none">{draft}</p>
        <div className="mt-5 px-1"><GoalSlider value={draft} onChange={setDraft} onCommit={() => {}} /></div>
        <BigButton className="mt-5" disabled={setGoal.isPending} onClick={() => setGoal.mutate(draft, { onSuccess: () => setOpen(false) })}>{t("profile.save")}</BigButton>
      </Sheet>
    </section>
  );
}
