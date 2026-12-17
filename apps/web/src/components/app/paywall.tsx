"use client";
import { useEffect } from "react";
import { Clock } from "lucide-react";
import { useI18n } from "@/i18n";
import { clockTime } from "@/lib/time";
import { track } from "@/lib/track";
import { BigButton } from "@/components/m/ui";
import { Sheet } from "@/components/m/sheet";

/** Bottom sheet shown when the daily tutor message limit (429 QUOTA) is reached. The pilot is free: no plans, no payment. */
export function Paywall({ open, onClose, resetAt }: { open: boolean; onClose: () => void; resetAt?: string; proLimit?: number }) {
  const { t } = useI18n();
  useEffect(() => {
    if (open) track("paywall_view", { source: "tutor_quota" });
  }, [open]);
  return (
    <Sheet open={open} onClose={onClose} label={t("quota.paywallTitle")}>
      <div className="flex items-center gap-3">
        <span className="card-ink grid h-12 w-12 shrink-0 place-items-center rounded-2xl"><Clock className="h-6 w-6" /></span>
        <h2 className="text-[19px] font-bold leading-snug tracking-tight">{t("quota.paywallTitle")}</h2>
      </div>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        {t("quota.paywallText", { time: resetAt ? clockTime(resetAt) : "" })}
      </p>
      <BigButton tone="ink" className="mt-5" onClick={onClose}>{t("quota.later")}</BigButton>
    </Sheet>
  );
}
