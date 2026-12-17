"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronDown, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api, ApiError, tokenStore } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Wordmark } from "@/components/wordmark";
import { AidosHead } from "@/components/aidos";
import { bigButtonClass } from "@/components/m/ui";

type Mode = "login" | "signup";
const field = "h-14 rounded-2xl border-2 border-border bg-card px-4 text-[16px] shadow-none focus-visible:border-primary focus-visible:ring-0";

function AuthForm() {
  const { t } = useI18n();
  const router = useRouter();
  const qc = useQueryClient();
  const params = useSearchParams();
  const refParam = (params.get("ref") ?? "").trim().slice(0, 32);
  const [mode, setMode] = useState<Mode>(refParam ? "signup" : "login");
  const [refCode, setRefCode] = useState(refParam);
  const [refOpen, setRefOpen] = useState(!!refParam);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.email.trim() || !form.password.trim()) return setError(t("auth.errorRequired"));
    if (mode === "signup" && form.password.length < 8) return setError(t("auth.passwordShort"));
    setError("");
    setLoading(true);
    try {
      const res =
        mode === "login"
          ? await api.login({ email: form.email.trim(), password: form.password })
          : await api.register({ name: form.name.trim() || form.email.split("@")[0], email: form.email.trim(), password: form.password, ...(refCode.trim() ? { referralCode: refCode.trim() } : {}) });
      tokenStore.set(res.token);
      qc.clear();
      toast.success(t("auth.success"));
      if (mode === "signup" && res.referral) {
        if (res.referral.ok) toast.success(t("refAuth.applied", { n: res.referral.proDays ?? 7 }));
        else toast(t("refAuth.failed"));
      }
      router.push("/app");
    } catch (err) {
      setError(err instanceof ApiError && err.status !== 0 ? err.message : err instanceof ApiError ? t("common.errorText") : t("auth.errorGeneric"));
      setLoading(false);
    }
  }

  return (
    <div data-desktop-shell className="flex min-h-dvh flex-col pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:grid lg:grid-cols-2 lg:pb-0">
      <div className="card-ink relative overflow-hidden rounded-b-[36px] px-5 pb-8 pt-safe lg:rounded-none lg:px-16 lg:pb-16 lg:pt-10">
        <div className="-ml-2 flex h-14 items-center gap-1">
          <Link href="/" aria-label={t("auth.backHome")} className="grid h-11 w-11 place-items-center rounded-full active:bg-white/10"><ArrowLeft className="h-5 w-5" /></Link>
          <Wordmark tone="invert" />
        </div>
        <AidosHead mood="happy" className="absolute right-3 top-14 h-[98px] w-[92px] rotate-6 lg:right-16 lg:top-1/3 lg:h-[240px] lg:w-[224px] drop-shadow-[0_8px_14px_rgba(0,0,0,0.3)]" />
        <h1 className="mt-4 max-w-[240px] text-[30px] font-black leading-tight tracking-tight lg:mt-24 lg:max-w-[420px] lg:text-[52px]">{t("auth.title")}</h1>
        <p className="mt-2 max-w-[260px] text-[15px] font-semibold text-ink-foreground/80 lg:mt-4 lg:max-w-[380px] lg:text-[19px]">{t("auth.subtitle")}</p>
      </div>
      <div className="flex flex-1 flex-col px-5 pt-6 lg:mx-auto lg:w-full lg:max-w-[440px] lg:justify-center lg:px-0 lg:pt-0">
        <div className="flex rounded-[20px] bg-secondary p-1.5" role="tablist">
          {(["login", "signup"] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(""); }}
              className={cn("h-11 flex-1 rounded-2xl text-[15px] font-extrabold transition-all", mode === m ? "bg-card text-primary shadow-soft" : "text-muted-foreground")}>
              {t(m === "login" ? "auth.loginTab" : "auth.signupTab")}
            </button>
          ))}
        </div>
        <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
          {mode === "signup" && (
            <div className="space-y-1.5">
              <Label htmlFor="name">{t("auth.name")}</Label>
              <Input id="name" autoComplete="name" value={form.name} onChange={set("name")} placeholder={t("auth.namePh")} className={field} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="email">{t("auth.email")}</Label>
            <Input id="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="off" value={form.email} onChange={set("email")} placeholder={t("auth.emailPh")} className={field} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">{t("auth.password")}</Label>
            <div className="relative">
              <Input id="password" type={showPw ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} value={form.password} onChange={set("password")} placeholder={t("auth.passwordPh")} className={cn(field, "pr-14")} />
              <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Жасыру" : "Көрсету"} aria-pressed={showPw} className="absolute right-1 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full text-muted-foreground active:bg-secondary">
                {showPw ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
          {mode === "signup" && (
            <div>
              <button type="button" onClick={() => setRefOpen((o) => !o)} aria-expanded={refOpen} className="flex min-h-[44px] items-center gap-1 text-[14px] font-semibold text-primary">
                {t("refAuth.toggle")} <ChevronDown className={cn("h-4 w-4 transition-transform", refOpen && "rotate-180")} />
              </button>
              {refOpen && (
                <Input id="referral" value={refCode} onChange={(e) => setRefCode(e.target.value)} placeholder={t("refAuth.ph")} aria-label={t("refAuth.ph")} autoCapitalize="characters" autoCorrect="off" className={cn(field, "mt-1 font-mono uppercase tracking-widest")} />
              )}
            </div>
          )}
          {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-[14px] font-bold text-destructive">{error}</p>}
          <button type="submit" disabled={loading} className={cn(bigButtonClass("ink"), "disabled:opacity-80")}>
            {loading ? (<><Loader2 className="h-5 w-5 animate-spin" /> {t("auth.loading")}</>) : t(mode === "login" ? "auth.submitLogin" : "auth.submitSignup")}
          </button>
        </form>
        <p className="mt-5 pb-2 text-center text-[13px] font-semibold leading-relaxed text-muted-foreground">{t("auth.termsPre")} <Link href="/privacy" className="underline underline-offset-2">{t("auth.termsLink")}</Link> {t("auth.termsPost")}</p>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
