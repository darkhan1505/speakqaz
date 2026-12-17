"use client";

import { useQuery } from "@tanstack/react-query";
import { Copy, Users } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { mistakeList } from "@/lib/mistakes";
import { queryKeys } from "@/lib/session";
import { EmptyState, Skeleton } from "@/components/states";
import { ActionBar, BigButton, SubHeader } from "@/components/m/ui";

export default function ReportPage() {
  const { t } = useI18n();
  const q = useQuery({ queryKey: queryKeys.report, queryFn: api.weeklyReport });
  const r = q.data;
  const mistakes = mistakeList(r?.mistakesTop);
  const copy = async () => {
    if (!r) return;
    const text = [
      `${t("report.title")} · ${t("report.sub")}`,
      `${t("report.minutes")}: ${r.minutesSpoken}; ${t("report.sessions")}: ${r.sessions}; XP: ${r.xp}; ${t("report.streak")}: ${r.streak}`,
      r.summaryKk,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("toast.copied"));
    } catch {
      toast.error(t("common.errorTitle"));
    }
  };
  return (
    <div>
      <SubHeader title={t("m.parentReport")} href="/app/results" />
      <div className="space-y-4 px-5 pb-36 pt-5">
        {q.isLoading ? (
          <Skeleton className="h-64" />
        ) : !r ? (
          <EmptyState icon={Users} title={t("report.title")} text={t("report.empty")} />
        ) : (
          <>
            <p className="text-[13px] text-muted-foreground">{t("report.sub")}</p>
            <dl className="grid grid-cols-2 gap-3">
              {[
                [t("report.minutes"), r.minutesSpoken],
                [t("report.sessions"), r.sessions],
                [t("report.xp"), r.xp],
                [t("report.streak"), r.streak],
              ].map(([l, v]) => (
                <div key={String(l)} className="card-soft rounded-2xl p-4">
                  <dd className="text-[26px] font-bold leading-none">{formatNumber(Number(v))}</dd>
                  <dt className="mt-1 text-[12.5px] text-muted-foreground">{l}</dt>
                </div>
              ))}
            </dl>
            {r.summaryKk && (
              <div className="card-ink rounded-3xl p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">{t("report.summary")}</p>
                <p className="mt-2 text-[15px] leading-relaxed">{r.summaryKk}</p>
              </div>
            )}
            {r.topics?.length > 0 && (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("report.topics")}</h2>
                <div className="flex flex-wrap gap-2">{r.topics.map((tp) => <span key={tp} className="rounded-full border border-border bg-card px-3.5 py-2 text-[14px] capitalize">{tp}</span>)}</div>
              </section>
            )}
            {mistakes.length > 0 && (
              <section>
                <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("report.mistakes")}</h2>
                <ul className="space-y-2">
                  {mistakes.map((m) => (
                    <li key={m.text} className="card-soft rounded-2xl p-3.5">
                      <p className="text-[15px] font-semibold">{m.text}</p>
                      {m.explain && <p className="mt-1 text-[13.5px] leading-relaxed text-foreground/70">{m.explain}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
      {r && <ActionBar><BigButton onClick={copy}><Copy className="h-5 w-5" /> {t("report.copy")}</BigButton></ActionBar>}
    </div>
  );
}
