"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Clock, Flame, Shield } from "lucide-react";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { queryKeys } from "@/lib/session";
import { countdown } from "@/lib/time";
import { cn } from "@/lib/utils";
import { ErrorState, Skeleton } from "@/components/states";
import { SubHeader } from "@/components/m/ui";

const zoneStyle: Record<string, string> = {
  promote: "border-success/40 bg-success-soft",
  demote: "border-destructive/30 bg-destructive/5",
  stay: "border-border bg-card",
};

export default function LeaguePage() {
  const { t } = useI18n();
  const q = useQuery({ queryKey: queryKeys.league, queryFn: api.league });
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  return (
    <div>
      <SubHeader title={t("league.title")} href="/app/results" />
      <div className="space-y-4 px-5 pb-10 pt-5">
        {q.isLoading && (<><Skeleton className="h-44" /><Skeleton className="h-72" /></>)}
        {q.isError && <ErrorState onRetry={() => q.refetch()} />}
        {q.data && (() => {
          const l = q.data;
          const left = countdown(l.endsAt, t, now);
          const tierName = t(`league.tiers.${l.tierName}`);
          const alone = l.standings.length <= 1;
          return (
            <>
              <section className="card-ink rounded-3xl p-5">
                <div className="flex items-center gap-4">
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-card text-foreground"><Shield className="h-8 w-8" /></span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">{t("league.sub")}</p>
                    <h1 className="text-[26px] font-bold leading-tight tracking-tight">{t("league.tierLabel", { name: tierName })}</h1>
                    <p className="text-[13px] opacity-80">{t("league.members", { n: l.size })}</p>
                  </div>
                </div>
                <p className="mt-4 flex items-center gap-2 rounded-2xl bg-white/10 px-3.5 py-2.5 text-[14px] font-semibold">
                  <Clock className="h-4 w-4 shrink-0" /> {left ? t("league.endsIn", { time: left }) : t("league.ended")}
                </p>
                {!alone && (
                  <div className="mt-3 space-y-1 text-[12.5px] opacity-80">
                    {l.promoteCount > 0 && <p className="flex items-center gap-1.5"><ArrowUp className="h-3.5 w-3.5 text-[hsl(152_60%_62%)]" /> {t("league.promoteInfo", { n: l.promoteCount })}</p>}
                    {l.demoteCount > 0 && <p className="flex items-center gap-1.5"><ArrowDown className="h-3.5 w-3.5 text-[hsl(0_85%_72%)]" /> {t("league.demoteInfo", { n: l.demoteCount })}</p>}
                  </div>
                )}
              </section>

              {alone && <p className="rounded-2xl bg-secondary px-4 py-3 text-[14px] text-muted-foreground">{t("league.alone")}</p>}

              <ol className="space-y-2" aria-label={t("league.title")}>
                {l.standings.map((r) => (
                  <li
                    key={r.userId}
                    aria-current={r.me ? "true" : undefined}
                    className={cn(
                      "flex min-h-[60px] items-center gap-3 rounded-2xl border px-3.5 py-2.5",
                      r.me ? "border-ink bg-ink text-ink-foreground" : zoneStyle[r.zone] ?? zoneStyle.stay,
                    )}
                  >
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full text-[13px] font-bold", r.me ? "bg-card text-foreground" : r.zone === "promote" ? "bg-success text-white" : r.zone === "demote" ? "bg-destructive text-white" : "bg-secondary")}>{r.rank}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 truncate text-[15px] font-semibold">
                        {r.name}
                        {r.me && <span className="rounded-full bg-primary px-2 py-0.5 text-[10.5px] font-bold text-primary-foreground">{t("league.you")}</span>}
                      </span>
                      <span className={cn("flex items-center gap-1 text-[12px]", r.me ? "opacity-80" : "text-muted-foreground")}>
                        <Flame className="h-3 w-3 text-accent" /> {t("league.streak", { n: r.streak })}
                        {!r.me && r.zone === "promote" && <span className="ml-1 font-semibold text-success">· {t("league.promote")}</span>}
                        {!r.me && r.zone === "demote" && <span className="ml-1 font-semibold text-destructive">· {t("league.demote")}</span>}
                      </span>
                    </span>
                    <span className="text-[15px] font-bold tabular-nums">{t("league.xp", { n: formatNumber(r.weeklyXp) })}</span>
                  </li>
                ))}
              </ol>
            </>
          );
        })()}
      </div>
    </div>
  );
}
