"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Gift, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { queryKeys } from "@/lib/session";
import { copyText, inviteUrl, shareOrCopy } from "@/lib/share";
import { shortDate } from "@/lib/time";
import { Input } from "@/components/ui/input";
import { ErrorState, Skeleton } from "@/components/states";
import { BigButton, SubHeader } from "@/components/m/ui";

export default function InvitePage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: queryKeys.referral, queryFn: api.referral });
  const [code, setCode] = useState("");
  const redeem = useMutation({
    mutationFn: (c: string) => api.redeem(c),
    onSuccess: (res) => {
      toast.success(t("invite.redeemed", { n: res.proDays ?? q.data?.proDaysPerReferral ?? 7 }));
      setCode("");
      qc.invalidateQueries({ queryKey: queryKeys.referral });
      qc.invalidateQueries({ queryKey: queryKeys.me });
    },
    onError: (e) => toast.error(e instanceof ApiError && e.status !== 0 ? e.message : t("common.errorText")),
  });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim()) redeem.mutate(code.trim());
  };
  const r = q.data;
  const days = r?.proDaysPerReferral ?? 7;
  return (
    <div>
      <SubHeader title={t("invite.title")} href="/app/profile" />
      <div className="space-y-5 px-5 pb-10 pt-5">
        {q.isLoading && (<><Skeleton className="h-56" /><Skeleton className="h-24" /></>)}
        {q.isError && <ErrorState onRetry={() => q.refetch()} />}
        {r && (
          <>
            <section className="card-ink rounded-3xl p-5">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-card text-foreground"><Gift className="h-6 w-6" /></span>
              <p className="mt-3 text-[15px] leading-snug opacity-80">{t("invite.sub", { n: days })}</p>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider opacity-80">{t("invite.code")}</p>
              <p className="mt-1 break-all font-mono text-[30px] font-bold tracking-[0.18em]">{r.code}</p>
              <div className="mt-4 flex gap-2.5">
                <button type="button" onClick={async () => { if (await copyText(r.code)) toast.success(t("invite.copied")); }} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white/10 text-[15px] font-semibold active:scale-[0.98]">
                  <Copy className="h-4 w-4" /> {t("invite.copy")}
                </button>
                <button type="button" onClick={() => shareOrCopy({ text: t("invite.shareText", { code: r.code }), url: inviteUrl(r.code), kind: "referral", copiedMsg: t("invite.copied") })} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-card text-[15px] font-semibold text-foreground active:scale-[0.98]">
                  <Share2 className="h-4 w-4" /> {t("invite.share")}
                </button>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3">
              <div className="card-soft rounded-2xl p-4">
                <p className="text-[26px] font-bold leading-none">{r.invited}</p>
                <p className="mt-1 text-[12.5px] text-muted-foreground">{t("invite.invited")}</p>
              </div>
              <div className="card-soft rounded-2xl p-4">
                <p className="text-[26px] font-bold leading-none">{r.proDaysEarned}</p>
                <p className="mt-1 text-[12.5px] text-muted-foreground">{t("invite.daysEarned")}</p>
              </div>
            </div>

            <section className="card-soft rounded-3xl p-4">
              <h2 className="text-[16px] font-semibold">{t("invite.redeemTitle")}</h2>
              {r.redeemed ? (
                <p className="mt-2 flex items-center gap-2 text-[14px] text-success"><Check className="h-4 w-4" /> {t("invite.redeemedAlready")}</p>
              ) : (
                <form onSubmit={onSubmit} className="mt-3 flex gap-2">
                  <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t("invite.redeemPh")} aria-label={t("invite.redeemPh")} autoCapitalize="characters" autoCorrect="off" className="h-12 min-w-0 flex-1 rounded-xl border-2 border-border bg-background px-3.5 font-mono text-[16px] uppercase tracking-widest shadow-none focus-visible:border-ink focus-visible:ring-0" />
                  <BigButton type="submit" tone="ink" disabled={redeem.isPending || !code.trim()} className="h-12 w-auto px-5 text-[15px]">
                    {redeem.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t("invite.redeemBtn")}
                  </BigButton>
                </form>
              )}
            </section>

            <section>
              <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("invite.list")}</h2>
              {r.referrals.length === 0 ? (
                <p className="rounded-2xl bg-secondary px-4 py-3 text-[14px] text-muted-foreground">{t("invite.listEmpty")}</p>
              ) : (
                <ul className="space-y-2">
                  {r.referrals.map((x, i) => (
                    <li key={`${x.name}-${i}`} className="card-soft flex min-h-[56px] items-center justify-between gap-3 rounded-2xl px-4 py-2">
                      <span className="truncate text-[15px] font-medium">{x.name}</span>
                      <span className="shrink-0 text-[12px] text-muted-foreground">{shortDate(x.joinedAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
