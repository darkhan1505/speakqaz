"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Crown, Flame, Gift, Loader2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { queryKeys, useMe } from "@/lib/session";
import { copyText } from "@/lib/share";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";
import { SubHeader } from "@/components/m/ui";

export default function FriendsPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const me = useMe();
  const friends = useQuery({ queryKey: queryKeys.friends, queryFn: api.friends });
  const board = useQuery({ queryKey: queryKeys.friendBoard, queryFn: api.friendBoard });
  const [value, setValue] = useState("");
  const refresh = () => {
    qc.invalidateQueries({ queryKey: queryKeys.friends });
    qc.invalidateQueries({ queryKey: queryKeys.friendBoard });
  };
  const fail = (e: unknown) => toast.error(e instanceof ApiError && e.status !== 0 ? e.message : t("common.errorText"));

  const add = useMutation({
    mutationFn: (v: string) => api.friendRequest(v.includes("@") ? { email: v } : { code: v }),
    onSuccess: () => { toast.success(t("friends.sent")); setValue(""); refresh(); },
    onError: fail,
  });
  const accept = useMutation({
    mutationFn: (id: string | number) => api.friendAccept(id),
    onSuccess: () => { toast.success(t("friends.accepted")); refresh(); },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: (id: string | number) => api.friendRemove(id),
    onSuccess: () => { toast(t("friends.removed")); refresh(); },
    onError: fail,
  });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    if (v) add.mutate(v);
  };
  const code = me.data?.referralCode;
  const f = friends.data;
  // POST /friends/:id/accept takes the friendship id; the incoming list may only carry the requester's user id.
  const incomingId = (r: { id: string; friendshipId?: string }) => r.friendshipId ?? r.id;

  return (
    <div>
      <SubHeader title={t("friends.title")} href="/app/results" />
      <div className="space-y-5 px-5 pb-10 pt-5">
        <p className="text-[14px] text-muted-foreground">{t("friends.sub")}</p>

        <section className="card-ink rounded-3xl p-5">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold"><UserPlus className="h-5 w-5" /> {t("friends.addTitle")}</h2>
          <form onSubmit={onSubmit} className="mt-3 flex gap-2">
            <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={t("friends.addPh")} aria-label={t("friends.addPh")} autoCapitalize="off" autoCorrect="off" className="h-12 min-w-0 flex-1 rounded-xl border-white/20 bg-white/10 px-3.5 text-[16px] text-ink-foreground placeholder:text-ink-foreground/50" />
            <button type="submit" disabled={add.isPending || !value.trim()} aria-label={t("friends.addBtn")} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-card text-foreground disabled:opacity-40">
              {add.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
            </button>
          </form>
          {code && (
            <button type="button" onClick={async () => { if (await copyText(code)) toast.success(t("invite.copied")); }} className="mt-3 flex min-h-[44px] w-full items-center justify-between rounded-xl bg-white/10 px-3.5 text-[13.5px]">
              <span className="opacity-80">{t("friends.myCode")}</span>
              <span className="font-mono text-[16px] font-bold tracking-widest">{code}</span>
            </button>
          )}
        </section>

        {f && f.incoming.length > 0 && (
          <section>
            <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("friends.incoming")}</h2>
            <ul className="space-y-2">
              {f.incoming.map((r) => (
                <li key={r.id} className="card-soft flex min-h-[64px] items-center gap-3 rounded-2xl px-3.5 py-2.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary text-[15px] font-bold">{r.name.slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{r.name}</span>
                  <button type="button" aria-label={t("friends.decline")} disabled={remove.isPending} onClick={() => remove.mutate(incomingId(r))} className="grid h-11 w-11 place-items-center rounded-full bg-secondary"><X className="h-5 w-5" /></button>
                  <button type="button" aria-label={t("friends.accept")} disabled={accept.isPending} onClick={() => { accept.mutate(incomingId(r)); }} className="grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-5 w-5" /></button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {f && f.outgoing.length > 0 && (
          <section>
            <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("friends.outgoing")}</h2>
            <ul className="space-y-2">
              {f.outgoing.map((r) => (
                <li key={r.id} className="card-soft flex min-h-[56px] items-center gap-3 rounded-2xl px-3.5 py-2">
                  <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{r.name}</span>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-[11.5px] font-semibold text-muted-foreground">{t("friends.pending")}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("friends.board")}</h2>
          {(board.isLoading || friends.isLoading) && <Skeleton className="h-48" />}
          {(board.isError || friends.isError) && <ErrorState onRetry={() => { board.refetch(); friends.refetch(); }} />}
          {board.data && f && (
            board.data.standings.length <= 1 ? (
              <EmptyState icon={UserPlus} title={t("friends.none")} text={t("friends.noneSub")} action={<Link href="/app/profile/invite" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-ink-foreground"><Gift className="h-4 w-4" /> {t("friends.invite")}</Link>} />
            ) : (
              <ol className="space-y-2">
                {board.data.standings.map((r) => {
                  const fr = f.friends.find((x) => x.id === r.id);
                  return (
                    <li key={r.id} className={cn("flex min-h-[60px] items-center gap-3 rounded-2xl border px-3.5 py-2.5", r.me ? "border-ink bg-ink text-ink-foreground" : "border-border bg-card")}>
                      <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-bold", r.me ? "bg-card text-foreground" : "bg-secondary")}>{r.rank === 1 ? <Crown className="h-4 w-4 text-accent" /> : r.rank}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold">{r.name}{r.me && <span className="ml-1.5 rounded-full bg-primary px-2 py-0.5 text-[10.5px] font-bold text-primary-foreground">{t("league.you")}</span>}</span>
                        <span className={cn("flex items-center gap-1 text-[12px]", r.me ? "opacity-80" : "text-muted-foreground")}>
                          {t("friends.level", { level: r.level })} · <Flame className="h-3 w-3 text-accent" /> {t("league.streak", { n: r.streak })}
                        </span>
                      </span>
                      <span className="text-[15px] font-bold tabular-nums">{t("league.xp", { n: formatNumber(r.weeklyXp) })}</span>
                      {fr && (
                        <button type="button" aria-label={t("friends.remove")} onClick={() => remove.mutate(fr.friendshipId)} className="-mr-1.5 grid h-10 w-10 place-items-center rounded-full text-muted-foreground active:bg-secondary"><X className="h-4 w-4" /></button>
                      )}
                    </li>
                  );
                })}
              </ol>
            )
          )}
        </section>
      </div>
    </div>
  );
}
