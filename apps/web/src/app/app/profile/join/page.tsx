"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GraduationCap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { queryKeys } from "@/lib/session";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/states";
import { SubHeader } from "@/components/m/ui";

export default function JoinClassPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const classes = useQuery({ queryKey: queryKeys.classes, queryFn: api.classes });
  const [code, setCode] = useState("");
  const join = useMutation({
    mutationFn: (c: string) => api.joinClass(c),
    onSuccess: () => {
      toast.success(t("classes.joined"));
      setCode("");
      qc.invalidateQueries({ queryKey: queryKeys.classes });
    },
    onError: (e) => toast.error(e instanceof ApiError && e.status !== 0 ? e.message : t("common.errorText")),
  });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim()) join.mutate(code.trim());
  };
  return (
    <div>
      <SubHeader title={t("classes.join")} href="/app/profile" />
      <div className="space-y-5 px-5 pb-10 pt-5">
        <section className="card-ink rounded-3xl p-5">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-card text-foreground"><GraduationCap className="h-6 w-6" /></span>
          <p className="mt-3 text-[15px] opacity-80">{t("classes.joinSub")}</p>
          <form onSubmit={onSubmit} className="mt-4 flex gap-2">
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t("classes.joinPh")} aria-label={t("classes.joinPh")} autoCapitalize="characters" autoCorrect="off" className="h-12 min-w-0 flex-1 rounded-xl border-white/20 bg-white/10 px-3.5 font-mono text-[16px] uppercase tracking-widest text-ink-foreground placeholder:text-ink-foreground/50" />
            <button type="submit" disabled={join.isPending || !code.trim()} className="flex h-12 shrink-0 items-center justify-center rounded-xl bg-card px-5 text-[15px] font-semibold text-foreground disabled:opacity-40">
              {join.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t("classes.joinBtn")}
            </button>
          </form>
        </section>

        <section>
          <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("classes.mine")}</h2>
          {classes.isLoading && <Skeleton className="h-20" />}
          {classes.data && classes.data.length === 0 && <p className="rounded-2xl bg-secondary px-4 py-3 text-[14px] text-muted-foreground">{t("classes.none")}</p>}
          <ul className="space-y-2">
            {classes.data?.map((c) => (
              <li key={c.id} className="card-soft flex min-h-[64px] items-center gap-3 rounded-2xl px-4 py-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary"><GraduationCap className="h-5 w-5" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold">{c.name}</span>
                  {c.teacher && <span className="block truncate text-[12.5px] text-muted-foreground">{t("classes.teacher", { name: c.teacher })}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
