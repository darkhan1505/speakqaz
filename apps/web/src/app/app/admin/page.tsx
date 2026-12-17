"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Area, AreaChart, Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Crown, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { useMe } from "@/lib/session";
import { shortDate } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { AdminLessons } from "@/components/app/admin-lessons";
import { EmptyState, ErrorState, Skeleton } from "@/components/states";
import { SubHeader } from "@/components/m/ui";

type Tab = "metrics" | "users" | "lessons";
const RANGES = [7, 14, 30, 90];
const pct = (v: number | null | undefined) => (v === null || v === undefined ? "-" : `${Math.round(v * 100)}%`);
const tick = { fontSize: 11, fill: "hsl(215 16% 42%)", fontWeight: 500 };
const dayTick = (d: string) => d.slice(8);

function Stat({ v, l }: { v: string | number; l: string }) {
  return (
    <div className="card-soft rounded-2xl p-3.5">
      <p className="text-[22px] font-bold leading-none tabular-nums">{v}</p>
      <p className="mt-1.5 text-[12px] leading-tight text-muted-foreground">{l}</p>
    </div>
  );
}

function Metrics() {
  const { t } = useI18n();
  const [days, setDays] = useState(14);
  const m = useQuery({ queryKey: ["admin-metrics", days], queryFn: () => api.adminMetrics(days) });
  const u = useQuery({ queryKey: ["admin-usage", days], queryFn: () => api.adminUsage(days) });
  const d = m.data;
  const a = u.data;
  const split = d ? [{ n: t("admin.free"), v: d.plans.free, c: "hsl(30 8% 11%)" }, { n: t("admin.pro"), v: d.plans.pro, c: "hsl(175 77% 26%)" }] : [];
  const funnel = d ? [{ n: t("admin.started"), v: d.funnel.lessonStartUsers, c: "hsl(30 8% 11%)" }, { n: t("admin.completed"), v: d.funnel.lessonCompleteUsers, c: "hsl(175 77% 26%)" }] : [];
  return (
    <div className="space-y-4">
      <div className="flex gap-2" role="group" aria-label={t("admin.range", { n: days })}>
        {RANGES.map((r) => (
          <button key={r} type="button" aria-pressed={r === days} onClick={() => setDays(r)} className={cn("h-10 flex-1 rounded-full text-[13.5px] font-semibold", r === days ? "bg-ink text-ink-foreground" : "border border-border bg-card text-muted-foreground")}>{t("admin.range", { n: r })}</button>
        ))}
      </div>
      {m.isLoading && <Skeleton className="h-64" />}
      {m.isError && <ErrorState onRetry={() => m.refetch()} />}
      {d && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat v={d.signups.total} l={t("admin.signups")} />
            <Stat v={d.signups.inRange} l={t("admin.signupsRange", { n: d.rangeDays })} />
            <Stat v={d.activeUsers.dau} l={t("admin.dau")} />
            <Stat v={d.activeUsers.wau} l={t("admin.wau")} />
            <Stat v={pct(d.retention.d1)} l={t("admin.d1")} />
            <Stat v={pct(d.retention.d7)} l={t("admin.d7")} />
          </div>

          <section className="card-soft rounded-3xl p-4">
            <h2 className="text-[15px] font-semibold">{t("admin.signupsRange", { n: d.rangeDays })}</h2>
            <div className="mt-3 h-36" role="img" aria-label={d.signups.perDay.map((x) => `${x.date} ${x.count}`).join(", ")}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={d.signups.perDay} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <XAxis dataKey="date" tickFormatter={dayTick} axisLine={false} tickLine={false} tick={tick} interval="preserveStartEnd" />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={tick} />
                  <Tooltip cursor={false} labelFormatter={(l) => String(l)} />
                  <Area type="monotone" dataKey="count" stroke="hsl(175 77% 26%)" strokeWidth={2.5} fill="hsl(175 60% 90%)" animationDuration={600} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="card-soft rounded-3xl p-4">
            <h2 className="text-[15px] font-semibold">{t("admin.funnel")}</h2>
            <div className="mt-2 h-24">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnel} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis type="category" dataKey="n" width={80} axisLine={false} tickLine={false} tick={tick} />
                  <Bar dataKey="v" radius={[0, 8, 8, 0]} barSize={22} label={{ position: "right", fontSize: 12, fontWeight: 700 }} animationDuration={600}>
                    {funnel.map((f) => <Cell key={f.n} fill={f.c} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[12.5px] text-muted-foreground">{t("admin.completeRate")}: <b className="text-foreground">{pct(d.funnel.startToCompleteRate)}</b></p>
          </section>

          <section className="card-soft rounded-3xl p-4">
            <h2 className="text-[15px] font-semibold">{t("admin.plans")}</h2>
            <div className="mt-2 h-20">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={split} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis type="category" dataKey="n" width={80} axisLine={false} tickLine={false} tick={tick} />
                  <Bar dataKey="v" radius={[0, 8, 8, 0]} barSize={20} label={{ position: "right", fontSize: 12, fontWeight: 700 }} animationDuration={600}>
                    {split.map((f) => <Cell key={f.n} fill={f.c} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}

      {u.isError && <ErrorState onRetry={() => u.refetch()} />}
      {a && (
        <section className="card-ink rounded-3xl p-4">
          <h2 className="text-[15px] font-semibold">{t("admin.ai")} <span className="text-[12px] font-normal opacity-80">· {a.provider}/{a.model}</span></h2>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              { v: a.totals.calls, l: t("admin.calls") },
              { v: (a.totals.inputTokens + a.totals.outputTokens).toLocaleString("ru-RU"), l: t("admin.tokens") },
              { v: `$${a.totals.costUsd.toFixed(4)}`, l: t("admin.cost") },
            ].map((c) => (
              <div key={c.l} className="rounded-xl bg-white/10 px-1 py-2.5"><p className="text-[16px] font-bold tabular-nums">{c.v}</p><p className="text-[11px] opacity-80">{c.l}</p></div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              { v: pct(a.totals.cacheHitRate), l: t("admin.cacheRate") },
              { v: pct(a.totals.ruleHitRate), l: t("admin.ruleRate") },
              { v: pct(a.totals.llmRate), l: t("admin.llmRate") },
            ].map((c) => (
              <div key={c.l} className="rounded-xl bg-white/10 px-1 py-2.5"><p className="text-[16px] font-bold">{c.v}</p><p className="text-[11px] opacity-80">{c.l}</p></div>
            ))}
          </div>
          <p className="mt-3 text-[12.5px] opacity-80">{t("admin.spentToday")}: ${a.spentTodayUsd.toFixed(4)} / ${a.dailyBudgetUsd}</p>
          <p className="mt-3 text-[12px] font-semibold uppercase tracking-wider opacity-80">{t("admin.responses")}</p>
          <div className="mt-1 h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={a.days} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <XAxis dataKey="date" tickFormatter={dayTick} axisLine={false} tickLine={false} tick={{ ...tick, fill: "hsl(40 30% 80%)" }} interval="preserveStartEnd" />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ ...tick, fill: "hsl(40 30% 80%)" }} />
                <Tooltip cursor={false} contentStyle={{ color: "#111" }} />
                <Bar dataKey="ruleHits" stackId="s" fill="hsl(40 30% 92%)" animationDuration={600} />
                <Bar dataKey="cacheHits" stackId="s" fill="hsl(173 58% 45%)" animationDuration={600} />
                <Bar dataKey="llmCalls" stackId="s" fill="hsl(38 92% 50%)" radius={[4, 4, 0, 0]} animationDuration={600} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}

function Users() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const users = useQuery({ queryKey: ["admin-users", q], queryFn: () => api.adminUsers(q) });
  const grant = useMutation({
    mutationFn: ({ id, days }: { id: string; days: number }) => api.adminGrantPro(id, days),
    onSuccess: () => { toast.success(t("admin.granted")); qc.invalidateQueries({ queryKey: ["admin-users"] }); },
    onError: (e) => toast.error(e instanceof ApiError && e.status !== 0 ? e.message : t("common.errorText")),
  });
  const onSubmit = (e: FormEvent) => { e.preventDefault(); setQ(input.trim()); };
  return (
    <div className="space-y-3">
      <form onSubmit={onSubmit} className="flex gap-2">
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("admin.search")} aria-label={t("admin.search")} type="search" autoCapitalize="off" className="h-12 min-w-0 flex-1 rounded-xl border-2 border-border bg-card px-3.5 text-[16px] shadow-none focus-visible:border-ink focus-visible:ring-0" />
        <button type="submit" aria-label={t("admin.search")} className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink text-ink-foreground">{users.isFetching ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}</button>
      </form>
      {users.isError && <ErrorState onRetry={() => users.refetch()} />}
      {users.data && users.data.length === 0 && <EmptyState title={t("admin.noUsers")} />}
      <ul className="space-y-2">
        {users.data?.map((u) => (
          <li key={u.id} className="card-soft rounded-2xl p-3.5">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{u.name}</p>
                <p className="truncate text-[12.5px] text-muted-foreground">{u.email}</p>
                <p className="mt-1 text-[12px] text-muted-foreground">{u.role} · {u.level}</p>
              </div>
              {u.plan === "pro" ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11.5px] font-bold text-accent-foreground"><Crown className="h-3 w-3" /> {u.proUntil ? shortDate(u.proUntil) : t("admin.pro")}</span>
              ) : (
                <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-[11.5px] font-semibold text-muted-foreground">{t("admin.free")}</span>
              )}
            </div>
            <div className="mt-2.5 flex gap-2">
              {[7, 30, 90].map((n) => (
                <button key={n} type="button" aria-label={`${t("admin.grant")}: ${n} ${t("admin.grantDays")}`} disabled={grant.isPending} onClick={() => grant.mutate({ id: u.id, days: n })} className="h-10 flex-1 rounded-full border border-border bg-background text-[13px] font-semibold active:bg-secondary disabled:opacity-50">{t("admin.pro")} +{n} {t("admin.grantDays")}</button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminPage() {
  const { t } = useI18n();
  const me = useMe();
  const [tab, setTab] = useState<Tab>("metrics");
  const tabs: [Tab, string][] = [["metrics", t("admin.tabMetrics")], ["users", t("admin.tabUsers")], ["lessons", t("admin.tabLessons")]];
  const allowed = me.data?.role === "admin";
  return (
    <div>
      <SubHeader title={t("admin.title")} href="/app/profile" />
      <div className="space-y-4 px-5 pb-10 pt-4">
        {me.isLoading && <Skeleton className="h-40" />}
        {me.data && !allowed && <EmptyState title={t("admin.noAccess")} />}
        {allowed && (
          <>
            <div className="flex rounded-2xl bg-secondary p-1" role="tablist">
              {tabs.map(([k, label]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("h-11 flex-1 rounded-xl text-[13.5px] font-semibold transition-colors", tab === k ? "bg-ink text-ink-foreground" : "text-muted-foreground")}>{label}</button>
              ))}
            </div>
            {tab === "metrics" && <Metrics />}
            {tab === "users" && <Users />}
            {tab === "lessons" && <AdminLessons />}
          </>
        )}
      </div>
    </div>
  );
}
