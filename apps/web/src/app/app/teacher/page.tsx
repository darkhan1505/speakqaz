"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, GraduationCap, Loader2, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { queryKeys, useMe } from "@/lib/session";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";
import { SubHeader } from "@/components/m/ui";

export default function TeacherPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const me = useMe();
  const classes = useQuery({ queryKey: queryKeys.classes, queryFn: api.classes });
  const [name, setName] = useState("");
  const create = useMutation({
    mutationFn: (n: string) => api.createClass(n),
    onSuccess: () => {
      toast.success(t("teacher.created"));
      setName("");
      qc.invalidateQueries({ queryKey: queryKeys.classes });
    },
    onError: (e) => toast.error(e instanceof ApiError && e.status !== 0 ? e.message : t("common.errorText")),
  });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) create.mutate(name.trim());
  };
  const allowed = me.data?.role === "teacher" || me.data?.role === "admin";
  return (
    <div>
      <SubHeader title={t("teacher.title")} href="/app/profile" />
      <div className="space-y-5 px-5 pb-10 pt-5">
        {me.data && !allowed && <EmptyState icon={GraduationCap} title={t("admin.noAccess")} />}
        {allowed && (
          <>
            <section className="card-ink rounded-3xl p-5">
              <h2 className="flex items-center gap-2 text-[16px] font-semibold"><Plus className="h-5 w-5" /> {t("teacher.create")}</h2>
              <form onSubmit={onSubmit} className="mt-3 flex gap-2">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("teacher.namePh")} aria-label={t("teacher.namePh")} maxLength={60} className="h-12 min-w-0 flex-1 rounded-xl border-white/20 bg-white/10 px-3.5 text-[16px] text-ink-foreground placeholder:text-ink-foreground/50" />
                <button type="submit" disabled={create.isPending || !name.trim()} className="flex h-12 shrink-0 items-center justify-center rounded-xl bg-card px-5 text-[15px] font-semibold text-foreground disabled:opacity-40">
                  {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t("teacher.createBtn")}
                </button>
              </form>
            </section>

            <section>
              <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("teacher.classes")}</h2>
              {classes.isLoading && <Skeleton className="h-24" />}
              {classes.isError && <ErrorState onRetry={() => classes.refetch()} />}
              {classes.data && classes.data.length === 0 && <EmptyState icon={Users} title={t("teacher.noClasses")} text={t("teacher.noClassesSub")} />}
              <ul className="space-y-2.5">
                {classes.data?.map((c) => (
                  <li key={c.id}>
                    <Link href={`/app/teacher/${c.id}`} className="card-soft flex min-h-[72px] items-center gap-3.5 rounded-2xl p-3.5 active:bg-secondary">
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-secondary"><Users className="h-6 w-6" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-semibold">{c.name}</span>
                        <span className="block text-[13px] text-muted-foreground">{t("teacher.students", { n: c.studentCount ?? 0 })}{c.joinCode && <> · <span className="font-mono tracking-wider">{c.joinCode}</span></>}</span>
                      </span>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
