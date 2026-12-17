"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, Crown, Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { clockTime } from "@/lib/time";
import { track } from "@/lib/track";
import { queryKeys } from "@/lib/session";
import { BigButton } from "@/components/m/ui";
import { Sheet } from "@/components/m/sheet";

/** Friendly bottom-sheet paywall shown when the daily tutor quota (429 QUOTA) is hit. */
export function Paywall({ open, onClose, resetAt, proLimit }: { open: boolean; onClose: () => void; resetAt?: string; proLimit?: number }) {
  const { t } = useI18n();
  useEffect(() => {
    if (open) track("paywall_view", { source: "tutor_quota" });
  }, [open]);
  const plans = useQuery({ queryKey: queryKeys.plans, queryFn: api.plans, enabled: open, staleTime: 300_000 });
  const proMax = plans.data?.plans.find((p) => p.id === "pro")?.tutorMsgsPerDay ?? proLimit;
  const checkout = useMutation({
    mutationFn: api.checkout,
    onSuccess: (res) => {
      if (res.status === "unavailable" || !res.url) toast(t("quota.soon"));
      else window.location.href = res.url;
    },
    onError: () => toast(t("quota.soon")),
  });
  const benefits = [t("quota.benefit1", { n: proMax ?? 200 }), t("quota.benefit2"), t("quota.benefit3")];
  return (
    <Sheet open={open} onClose={onClose} label={t("quota.paywallTitle")}>
      <div className="flex items-center gap-3">
        <span className="card-ink grid h-12 w-12 shrink-0 place-items-center rounded-2xl"><Crown className="h-6 w-6" /></span>
        <h2 className="text-[19px] font-bold leading-snug tracking-tight">{t("quota.paywallTitle")}</h2>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        {t("quota.paywallText", { time: resetAt ? clockTime(resetAt) : "" })}
      </p>
      <ul className="mt-4 space-y-2 rounded-2xl bg-background p-4">
        {benefits.map((b) => (
          <li key={b} className="flex items-start gap-2.5 text-[15px] font-medium">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-3 w-3" strokeWidth={3.5} /></span>
            {b}
          </li>
        ))}
      </ul>
      <Link href="/app/profile/invite" onClick={() => track("share", { kind: "paywall_cta" })} className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-[16px] font-semibold text-primary-foreground active:scale-[0.98]">
        <Gift className="h-5 w-5" /> {t("quota.referralCta")}
      </Link>
      <BigButton
        tone="ink"
        className="mt-2.5"
        disabled={checkout.isPending}
        onClick={() => {
          track("upgrade_click", { source: "tutor_quota" });
          checkout.mutate();
        }}
      >
        {checkout.isPending && <Loader2 className="h-5 w-5 animate-spin" />} {t("quota.upgrade")}
      </BigButton>
      <button type="button" onClick={onClose} className="mt-1 h-12 w-full text-[15px] font-medium text-muted-foreground">{t("quota.later")}</button>
    </Sheet>
  );
}
