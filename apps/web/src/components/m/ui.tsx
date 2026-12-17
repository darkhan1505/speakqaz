"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

/** Sticky sub-page header: back arrow + title (+ optional right slot). */
export function SubHeader({ title, href, onBack, right }: { title: string; href?: string; onBack?: () => void; right?: ReactNode }) {
  const router = useRouter();
  const btn = "grid h-11 w-11 shrink-0 place-items-center rounded-full text-foreground active:bg-secondary";
  return (
    <header className="sticky top-0 z-30 flex items-center gap-1 border-b border-border/50 bg-background/90 px-2 pt-safe backdrop-blur-xl">
      <div className="flex h-14 w-full items-center gap-1">
        {href ? (
          <Link href={href} aria-label="Артқа" className={btn}><ArrowLeft className="h-5 w-5" /></Link>
        ) : (
          <button type="button" aria-label="Артқа" onClick={onBack ?? (() => router.back())} className={btn}><ArrowLeft className="h-5 w-5" /></button>
        )}
        <h1 className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-tight">{title}</h1>
        {right}
      </div>
    </header>
  );
}

/** Fixed bottom action area (primary button) that stays inside the phone column. */
export function ActionBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center lg:pl-64">
      <div className={cn("pointer-events-auto w-full max-w-[480px] lg:max-w-[820px] bg-gradient-to-t from-background via-background/95 to-transparent px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6", className)}>{children}</div>
    </div>
  );
}

/** Chunky action button. `ink` (default) is the golden call-to-action; one per screen. */
export const bigButtonClass = (tone: "ink" | "primary" | "light" | "danger" | "dark" = "ink") =>
  cn(
    "press flex h-14 w-full items-center justify-center gap-2 rounded-[20px] text-[17px] font-extrabold disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground disabled:shadow-none disabled:active:translate-y-0",
    tone === "ink" && "bg-accent text-accent-foreground [--press:36_90%_32%]",
    tone === "primary" && "bg-primary text-primary-foreground [--press:178_70%_14%]",
    tone === "dark" && "bg-ink text-ink-foreground [--press:178_70%_6%]",
    tone === "light" && "border border-border bg-card text-foreground [--press:40_20%_80%]",
    tone === "danger" && "bg-destructive text-destructive-foreground [--press:0_70%_30%]",
  );

export function BigButton({ className, tone = "ink", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "ink" | "primary" | "light" | "danger" | "dark" }) {
  return <button type="button" {...props} className={cn(bigButtonClass(tone), className)} />;
}

export function Segments({ total, done, className }: { total: number; done: number; className?: string }) {
  return (
    <div className={cn("flex gap-1", className)} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className={cn("h-1.5 flex-1 rounded-full", i < done ? "bg-current" : "bg-current opacity-20")} />
      ))}
    </div>
  );
}

export function Bar({ value, className, tone = "ink" }: { value: number; className?: string; tone?: "ink" | "light" | "primary" }) {
  return (
    <div className={cn("h-2 overflow-hidden rounded-full", tone === "light" ? "bg-white/20" : "bg-secondary", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn("h-full rounded-full transition-all duration-500", tone === "light" ? "bg-white" : tone === "primary" ? "bg-primary" : "bg-ink")} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
