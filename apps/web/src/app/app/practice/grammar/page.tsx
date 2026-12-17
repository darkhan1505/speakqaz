"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/session";
import { EmptyState, Skeleton } from "@/components/states";
import { SubHeader } from "@/components/m/ui";
import { mistakeList } from "@/lib/mistakes";

export default function GrammarPage() {
  const { t } = useI18n();
  const report = useQuery({ queryKey: queryKeys.report, queryFn: api.weeklyReport });
  const items = report.data ? mistakeList(report.data.mistakesTop) : [];
  return (
    <div>
      <SubHeader title={t("m.grammarTips")} href="/app/practice" />
      <div className="space-y-3 px-5 pb-10 pt-5">
        {report.isLoading ? (
          <Skeleton className="h-32" />
        ) : items.length === 0 ? (
          <EmptyState icon={Sparkles} title={t("m.noMistakes")} text={t("m.noMistakesSub")} action={<Link href="/app/speak" className="rounded-full bg-ink px-5 py-3 text-sm font-semibold text-ink-foreground">{t("m.aidosTitle")}</Link>} />
        ) : (
          items.map((m) => (
            <article key={m.text} className="card-soft rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[17px] font-semibold">{m.text}</h2>
                {m.count ? <span className="rounded-full bg-secondary px-2 py-0.5 text-[12px] font-semibold text-muted-foreground">×{m.count}</span> : null}
              </div>
              {m.explain && <p className="mt-1.5 text-[14px] leading-relaxed text-foreground/75">{m.explain}</p>}
            </article>
          ))
        )}
      </div>
    </div>
  );
}
