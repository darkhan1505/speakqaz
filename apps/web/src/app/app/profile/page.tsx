"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Bell, BookOpen, Check, ChevronRight, Clock, Crown, Flame, Gift, GraduationCap, LogOut, Pencil, ShieldCheck, Target, Users, X, Zap } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { queryKeys, useLogout, useMe } from "@/lib/session";
import { storage } from "@/lib/storage";
import { shortDate } from "@/lib/time";
import { DEFAULT_WEEKLY_GOAL, GoalSlider, useSetGoal } from "@/components/app/goal";
import type { User } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ErrorState, Skeleton } from "@/components/states";
import { AidosBadge } from "@/components/aidos";

function ProfileCard({ user }: { user: User }) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();
  const save = async () => {
    const next = name.trim();
    if (!next || next === user.name) { setName(user.name); setEditing(false); return; }
    setSaving(true);
    try {
      const updated = await api.updateName(next);
      qc.setQueryData(queryKeys.me, updated);
      setName(updated.name);
      setEditing(false);
      toast.success(t("profile.saved"));
    } catch {
      toast.error(t("common.errorText"));
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="card-ink flex items-center gap-4 rounded-3xl p-5">
      <AidosBadge size={72} mood="happy" />
      <div className="min-w-0 flex-1">
        {editing ? (
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <Input value={name} onChange={(e) => setName(e.target.value)} aria-label={t("auth.name")} className="h-11 rounded-xl border-white/20 bg-white/10 text-[16px] text-ink-foreground" />
            <button type="submit" disabled={saving} aria-label={t("profile.save")} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-card text-foreground"><Check className="h-5 w-5" /></button>
            <button type="button" onClick={() => setEditing(false)} aria-label={t("profile.cancel")} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10"><X className="h-5 w-5" /></button>
          </form>
        ) : (
          <div className="flex items-center gap-1">
            <h1 className="truncate text-[22px] font-bold tracking-tight">{name}</h1>
            <button type="button" onClick={() => setEditing(true)} aria-label={t("profile.edit")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full opacity-80"><Pencil className="h-4 w-4" /></button>
          </div>
        )}
        <p className="truncate text-[13.5px] opacity-80">{user.email}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold">{t("common.level")}: {user.level}</span>
        </div>
      </div>
    </section>
  );
}

export default function ProfilePage() {
  const { t } = useI18n();
  const me = useMe();
  const logout = useLogout();
  const progress = useQuery({ queryKey: queryKeys.progress, queryFn: api.progress });
  const [reminder, setReminder] = useState(() => storage.getReminder());
  const setGoalMut = useSetGoal();
  const [goalDraft, setGoalDraft] = useState<number | null>(null);

  if (me.isLoading) return <div className="space-y-4"><Skeleton className="h-28" /><Skeleton className="h-24" /><Skeleton className="h-48" /></div>;
  if (me.isError || !me.data) return <ErrorState onRetry={() => me.refetch()} />;
  const goal = goalDraft ?? me.data.weeklyGoalMin ?? DEFAULT_WEEKLY_GOAL;
  const role = me.data.role;
  const minutes = progress.data?.weekly?.reduce((a, d) => a + d.minutes, 0) ?? 0;
  const items = [
    { icon: BookOpen, value: String(progress.data?.lessonsCompleted ?? 0), label: t("profile.lessonsDone") },
    { icon: Clock, value: String(minutes), label: t("profile.minutesSpoken") },
    { icon: Zap, value: formatNumber(me.data.xp), label: t("dash.xpLabel") },
    { icon: Flame, value: String(me.data.streak), label: t("common.streak") },
  ];
  return (
    <div className="space-y-5">
      <h2 className="sr-only">{t("profile.title")}</h2>
      <ProfileCard key={me.data.name} user={me.data} />

      <section>
        <h2 className="mb-2.5 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("profile.statsTitle")}</h2>
        <div className="grid grid-cols-2 gap-3">
          {items.map(({ icon: Icon, value, label }) => (
            <div key={label} className="card-soft rounded-[24px] p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary"><Icon className="h-5 w-5" strokeWidth={2.5} /></span>
              <p className="mt-3 text-[28px] font-black leading-none">{value}</p>
              <p className="mt-1 text-[13px] font-bold text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2.5">
        {[
          { href: "/app/profile/invite", icon: Gift, title: t("m2.inviteRow"), sub: t("m2.inviteRowSub"), show: true },
          { href: "/app/profile/join", icon: Users, title: t("classes.join"), sub: t("classes.joinSub"), show: true },
          { href: "/app/teacher", icon: GraduationCap, title: t("m2.teacherRow"), sub: t("teacher.rowSub"), show: role === "teacher" || role === "admin" },
          { href: "/app/admin", icon: ShieldCheck, title: t("m2.adminRow"), sub: t("admin.rowSub"), show: role === "admin" },
        ].filter((r) => r.show).map((r) => (
          <Link key={r.href} href={r.href} className="card-soft flex min-h-[68px] items-center gap-3.5 rounded-2xl p-3.5 active:bg-secondary">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-secondary"><r.icon className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-semibold">{r.title}</span>
              <span className="block text-[12.5px] leading-snug text-muted-foreground">{r.sub}</span>
            </span>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </Link>
        ))}
      </section>

      <section className="card-soft rounded-3xl p-4">
        <h2 className="text-[16px] font-semibold">{t("profile.settingsTitle")}</h2>
        <div className="mt-2 divide-y divide-border">
          <div className="flex min-h-[64px] items-center justify-between gap-3 py-2">
            <div className="flex items-start gap-3">
              <Bell className="mt-0.5 h-5 w-5 text-primary" />
              <div>
                <p className="text-[15px] font-medium" id="reminder-label">{t("profile.notifications")}</p>
                <p className="text-[12.5px] text-muted-foreground">{t("m.reminders")}</p>
              </div>
            </div>
            <Switch aria-labelledby="reminder-label" className="h-7 w-12 [&>span]:h-6 [&>span]:w-6 [&>span]:data-[state=checked]:translate-x-5" checked={reminder} onCheckedChange={(on) => { setReminder(on); storage.setReminder(on); toast(t("toast.saved")); }} />
          </div>
          <div className="py-3.5">
            <div className="flex items-start gap-3">
              <Target className="mt-0.5 h-5 w-5 text-primary" />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-[15px] font-medium">{t("goal.weeklyMin")}</p>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[13px] font-semibold text-primary">{goal}</span>
                </div>
                <div className="mt-4"><GoalSlider value={goal} onChange={setGoalDraft} onCommit={(v) => setGoalMut.mutate(v, { onSettled: () => setGoalDraft(null) })} /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button type="button" className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-destructive/30 text-[15px] font-semibold text-destructive active:bg-destructive/5">
            <LogOut className="h-5 w-5" /> {t("profile.logout")}
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent className="w-[calc(100%-2.5rem)] max-w-[420px] rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>{t("profile.logoutConfirm")}</AlertDialogTitle>
            <AlertDialogDescription>{t("profile.logoutNote")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="h-12 rounded-full">{t("profile.cancel")}</AlertDialogCancel>
            <AlertDialogAction className="h-12 rounded-full" onClick={logout}>{t("profile.signOut")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
