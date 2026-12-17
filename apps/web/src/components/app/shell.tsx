"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Bell, BookOpen, ChartNoAxesColumn, Dumbbell, Flame, House, Target, User } from "lucide-react";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { useNotifications } from "@/lib/notifications";
import { queryKeys, useRequireAuth } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Wordmark } from "@/components/wordmark";
import { Spinner } from "@/components/states";
import { Sheet } from "@/components/m/sheet";
import { Pwa } from "@/components/app/pwa";
import { track } from "@/lib/track";

const tabs = [
  { to: "/app", key: "tabs.home", icon: House, exact: true },
  { to: "/app/learn", key: "tabs.learn", icon: BookOpen },
  { to: "/app/practice", key: "tabs.practice", icon: Dumbbell },
  { to: "/app/results", key: "tabs.results", icon: ChartNoAxesColumn },
  { to: "/app/profile", key: "tabs.profile", icon: User },
];

/** Routes that render their own full-screen chrome (no top bar / tab bar). */
const wideRoute = (p: string) => /^\/app\/(teacher|admin)(\/|$)/.test(p);
const fullscreen = (p: string) => p.startsWith("/app/lesson/") || p === "/app/speak" || /^\/app\/(practice|results|profile)\/.+/.test(p) || /^\/app\/(teacher|admin)(\/|$)/.test(p);

function Bell_({ progress }: { progress: Parameters<typeof useNotifications>[0] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const { items, unseen, markSeen } = useNotifications(progress);
  const icons = { goal: Target, streak: Flame, done: Bell };
  return (
    <>
      <button
        type="button"
        aria-label={t("m.notifTitle")}
        onClick={() => {
          setOpen(true);
          markSeen();
        }}
        className="relative grid h-11 w-11 place-items-center rounded-full active:bg-secondary"
      >
        <Bell className="h-[22px] w-[22px]" />
        {unseen > 0 && (
          <span className="absolute right-1.5 top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[11px] font-bold leading-none text-ink-foreground">{unseen}</span>
        )}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} label={t("m.notifTitle")}>
        <h2 className="text-lg font-semibold">{t("m.notifTitle")}</h2>
        <ul className="mt-3 space-y-2">
          {items.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">{t("m.notifEmpty")}</li>}
          {items.map((n) => {
            const Icon = icons[n.kind];
            return (
              <li key={n.id} className="flex items-start gap-3 rounded-2xl bg-background p-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-ink text-ink-foreground"><Icon className="h-5 w-5" /></span>
                <div>
                  <p className="text-[15px] font-semibold">{t(n.titleKey, n.vars)}</p>
                  <p className="mt-0.5 text-[13px] text-muted-foreground">{t(n.subKey, n.vars)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
}
function DesktopSidebar({ pathname, progress }: { pathname: string; progress: Parameters<typeof useNotifications>[0] }) {
  const { t } = useI18n();
  const isActive = (item: (typeof tabs)[number]) => (item.exact ? pathname === item.to : pathname.startsWith(item.to));
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-card px-4 pb-6 pt-6 lg:flex">
      <Link href="/app" aria-label="SpeakQaz AI" className="px-3 py-2"><Wordmark /></Link>
      <nav aria-label="App" className="mt-8 flex flex-1 flex-col gap-1.5">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.to}
              href={item.to}
              aria-current={active ? "page" : undefined}
              className={cn("flex min-h-[52px] items-center gap-3 rounded-2xl px-4 text-[16px] transition-colors", active ? "bg-primary-soft font-extrabold text-primary" : "font-bold text-muted-foreground hover:bg-secondary")}
            >
              <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.5 : 2} />
              {t(item.key)}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center justify-between rounded-2xl bg-background px-3 py-1.5">
        <span className="text-[14px] font-bold text-muted-foreground">{t("m.notifTitle")}</span>
        <Bell_ progress={progress} />
      </div>
    </aside>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const ready = useRequireAuth();
  const progress = useQuery({ queryKey: queryKeys.progress, queryFn: api.progress, enabled: ready });

  useEffect(() => {
    if (ready) track("page_view", { path: pathname.replace(/\/lesson\/.+/, "/lesson/:id") });
  }, [ready, pathname]);

  if (!ready) return <Spinner />;
  const column = wideRoute(pathname) ? "lg:max-w-[1040px]" : "lg:max-w-[820px]";
  if (fullscreen(pathname))
    return (
      <div data-desktop-shell className="min-h-dvh lg:pl-64">
        <Pwa />
        <DesktopSidebar pathname={pathname} progress={progress.data} />
        <div className={cn("mx-auto w-full", column)}>{children}</div>
      </div>
    );

  const isActive = (item: (typeof tabs)[number]) => (item.exact ? pathname === item.to : pathname.startsWith(item.to));

  return (
    <div data-desktop-shell className="min-h-dvh lg:pl-64">
      <Pwa />
      <DesktopSidebar pathname={pathname} progress={progress.data} />
      <div className={cn("mx-auto w-full", column)}>
      <header className="sticky top-0 z-30 bg-background/90 pt-safe backdrop-blur-xl lg:hidden">
        <div className="flex h-16 items-center justify-between pl-5 pr-2">
          <Link href="/app" aria-label="SpeakQaz AI" className="py-2"><Wordmark /></Link>
          <Bell_ progress={progress.data} />
        </div>
      </header>
      <main className="px-5 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3 lg:px-10 lg:pb-16 lg:pt-10">{children}</main>
      </div>
      <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 flex justify-center lg:hidden">
        <div className="w-full max-w-[480px] rounded-t-[28px] border-t border-border bg-card/95 pb-safe shadow-[0_-8px_30px_-12px_#0a2a2826] backdrop-blur-xl">
          <div className="flex items-stretch justify-around px-2 pt-1.5">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = isActive(item);
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex min-h-[60px] flex-1 flex-col items-center justify-center gap-0.5 text-[12px]", active ? "font-extrabold text-primary" : "font-bold text-muted-foreground")}
                >
                  <span className={cn("grid h-8 w-14 place-items-center rounded-full transition-colors", active && "bg-primary-soft")}>
                    <Icon className="h-[23px] w-[23px]" strokeWidth={active ? 2.5 : 2} />
                  </span>
                  {t(item.key)}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
