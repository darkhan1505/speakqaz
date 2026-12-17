"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check, Flame, Languages, Mic, Sparkles, Target, Users } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Wordmark } from "@/components/wordmark";
import { Reveal } from "@/components/reveal";
import { AidosFull, AidosBadge } from "@/components/aidos";
import { bigButtonClass } from "@/components/m/ui";

type Item = { title: string; text: string };
const eyebrow = "text-[12px] font-extrabold uppercase tracking-[0.12em] text-primary";
const h2 = "mt-2 text-[28px] font-black leading-tight tracking-tight text-balance";

export function LandingHeader() {
  const { t } = useI18n();
  return (
    <header className="absolute inset-x-0 top-0 z-30 pt-safe">
      <div className="flex h-16 items-center justify-between pl-5 pr-3">
        <Link href="/" aria-label="SpeakQaz AI"><Wordmark tone="invert" /></Link>
        <Link href="/auth" className="flex h-11 items-center rounded-full bg-white/15 px-5 text-[15px] font-extrabold text-ink-foreground backdrop-blur active:bg-white/25">{t("nav.login")}</Link>
      </div>
    </header>
  );
}

const demo = [
  { role: "ai", text: "Hi! I'm Aidos. What's your name?" },
  { role: "user", text: "My name Aruzhan.", fix: "My name is Aruzhan." },
  { role: "ai", text: "Nice to meet you, Aruzhan!" },
] as const;

export function Hero() {
  const { t, dict } = useI18n();
  return (
    <section>
      <div data-wide-hero className="card-ink relative overflow-hidden rounded-b-[40px] px-5 pb-24 pt-24 lg:pb-28 lg:pt-32">
        <div className="mx-auto max-w-[1120px] lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-x-16">
          <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 text-[13px] font-extrabold text-accent ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5" /> {t("landing.hero.badge")}
            </span>
            <h1 className="mt-4 max-w-[270px] text-[40px] font-black leading-[1.05] tracking-tight text-balance lg:max-w-[640px] lg:text-[68px]">
              {t("landing.hero.title1")} <span className="text-accent">{t("landing.hero.title2")}</span>
            </h1>
            <p className="mt-4 max-w-[320px] text-[16px] font-semibold leading-relaxed text-ink-foreground/80 lg:max-w-[520px] lg:text-[20px]">{t("landing.hero.subtitle")}</p>
          </div>
          {/* Aidos in full height: centered between text and button on phones, to the right of the text block on desktop */}
          <div className="relative mx-auto mt-5 flex h-[220px] w-[130px] justify-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:h-[460px] lg:w-[272px]">
            <span className="absolute bottom-[1.5%] left-1/2 h-[4%] w-[62%] -translate-x-1/2 rounded-[50%] bg-black/35 blur-md" aria-hidden="true" />
            <AidosFull mood="hi" title="Айдос" className="relative h-full w-auto" />
          </div>
          <div className="mt-6 lg:col-start-1 lg:row-start-2 lg:mt-8 lg:self-start">
            <Link href="/auth" className={cn(bigButtonClass("ink"), "lg:max-w-[360px]")}>
              {t("landing.hero.ctaPrimary")} <ArrowRight className="h-5 w-5" strokeWidth={3} />
            </Link>
            <p className="mt-3 text-center text-[13.5px] font-bold text-ink-foreground/70 lg:max-w-[360px]">{t("landing.hero.note")}</p>
          </div>
        </div>
      </div>

      <div className="relative z-10 -mt-16 px-5 lg:mx-auto lg:max-w-[480px]">
        <div className="card-soft rounded-[28px] p-4 shadow-lift" aria-label={t("landing.hero.previewLabel")}>
          <div className="flex items-center gap-2.5">
            <AidosBadge size={40} mood="happy" online />
            <div>
              <p className="text-[15px] font-black leading-tight">Айдос</p>
              <p className="text-[12px] font-bold text-muted-foreground">{t("tutor.online")}</p>
            </div>
          </div>
          <div className="mt-4 space-y-2.5">
            {demo.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + i * 0.2 }} className={cn("flex flex-col gap-1.5", m.role === "user" ? "items-end" : "items-start")}>
                <div className={cn("max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] font-bold", m.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-secondary")}>{m.text}</div>
                {"fix" in m && (
                  <div className="w-[88%] rounded-2xl border border-accent/40 bg-accent-soft p-3 text-foreground">
                    <p className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-accent-foreground/70"><Sparkles className="h-3 w-3" /> {t("tutor.correctionTitle")}</p>
                    <p className="mt-0.5 text-[15px] font-black">{m.fix}</p>
                    <p className="text-[13px] font-semibold leading-snug text-foreground/70">Ағылшынша «is» етістігін тастап кетпейді.</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-3 rounded-full bg-primary-soft p-2">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-accent text-accent-foreground"><Mic className="h-5 w-5" /></span>
            <div className="flex flex-1 items-end gap-[3px]" aria-hidden="true">
              {[0.4, 0.9, 0.55, 1, 0.7, 0.35, 0.8, 0.5, 0.95, 0.45, 0.7, 0.4, 0.8, 0.5].map((h, i) => <span key={i} className="w-[3px] rounded-full bg-primary/70" style={{ height: `${8 + h * 16}px`, animation: `sq-wave 1.1s ease-in-out ${i * 0.08}s infinite` }} />)}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {dict.landing.hero.chips.map((c) => <span key={c} className="rounded-full bg-primary-soft px-3.5 py-1.5 text-[13px] font-extrabold text-primary">{c}</span>)}
        </div>
      </div>
    </section>
  );
}

export function Steps() {
  const { t, dict } = useI18n();
  const items = dict.landing.steps.items as Item[];
  return (
    <section id="how" className="px-5 py-8 lg:py-14">
      <Reveal>
        <p className={eyebrow}>{t("landing.steps.eyebrow")}</p>
        <h2 className={h2}>{t("landing.steps.title")}</h2>
      </Reveal>
      <ol className="relative mt-6 space-y-5 lg:grid lg:grid-cols-3 lg:gap-5 lg:space-y-0">
        <span className="absolute bottom-6 left-[17px] top-6 w-0.5 bg-border lg:hidden" aria-hidden="true" />
        {items.map((it, i) => (
          <Reveal key={it.title} delay={i * 0.06}>
            <li className="relative flex gap-4 lg:h-full lg:flex-col lg:gap-3">
              <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-[15px] font-black text-accent-foreground ring-4 ring-background">{i + 1}</span>
              <div className="card-soft flex-1 rounded-2xl p-4 lg:p-6">
                <h3 className="text-[17px] font-black">{it.title}</h3>
                <p className="mt-1 text-[15px] font-semibold leading-relaxed text-muted-foreground">{it.text}</p>
              </div>
            </li>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

const featureIcons = [Mic, Languages, Target, Flame, Users];
const featureTints = ["bg-primary-soft text-primary", "bg-accent/25 text-accent-foreground", "bg-sky text-[hsl(200_80%_28%)]", "bg-fox/15 text-fox", "bg-accent/25 text-accent-foreground", "bg-primary-soft text-primary"];
export function Features() {
  const { t, dict } = useI18n();
  const items = dict.landing.features.items as Item[];
  return (
    <section id="features" className="px-5 py-8 lg:py-14">
      <Reveal>
        <p className={eyebrow}>{t("landing.features.eyebrow")}</p>
        <h2 className={h2}>{t("landing.features.title")}</h2>
      </Reveal>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-5">
        {items.map((it, i) => {
          const Icon = featureIcons[i % featureIcons.length];
          return (
            <Reveal key={it.title} delay={(i % 2) * 0.05}>
              <div className="card-soft h-full rounded-2xl p-4">
                <span className={cn("grid h-11 w-11 place-items-center rounded-2xl", featureTints[i % featureTints.length])}><Icon className="h-5 w-5" strokeWidth={2.5} /></span>
                <h3 className="mt-3 text-[16px] font-black leading-snug">{it.title}</h3>
                <p className="mt-1 text-[13.5px] font-semibold leading-snug text-muted-foreground">{it.text}</p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

/** Куда ведёт «Бізбен байланысу». Задаётся через NEXT_PUBLIC_CONTACT_EMAIL при сборке. */
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
const contactHref = CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}?subject=SpeakQaz` : "/auth";

type OrgPlan = { name: string; price: string; hint: string; sub: string; who: string; features: string[] };

export function Pricing() {
  const { t, dict } = useI18n();
  const p = dict.landing.pricing;
  const orgs: (OrgPlan & { badge: boolean })[] = [
    { ...(p.group as OrgPlan), badge: true },
    { ...(p.region as OrgPlan), badge: false },
  ];
  const personal = p.personal as { name: string; options: { period: string; price: string; save: string }[]; hint: string; features: string[] };
  const featureList = (items: string[], dark: boolean) => (
    <ul className="mt-4 space-y-2">
      {items.map((f) => <li key={f} className="flex items-start gap-2 text-[15px] font-bold"><Check className={cn("mt-0.5 h-4 w-4 shrink-0", dark ? "text-accent" : "text-primary")} strokeWidth={3.5} /> {f}</li>)}
    </ul>
  );
  return (
    <section id="pricing" className="px-5 py-8 lg:py-14">
      <Reveal>
        <p className={eyebrow}>{t("landing.pricing.eyebrow")}</p>
        <h2 className={h2}>{t("landing.pricing.title")}</h2>
      </Reveal>
      <Reveal>
        <div className="card-ink mt-5 flex flex-col items-start gap-4 rounded-3xl p-5 lg:flex-row lg:items-center lg:justify-between lg:p-7">
          <p className="text-[20px] font-black leading-snug text-balance lg:max-w-[640px] lg:text-[26px]">{t("landing.pricing.pilot")}</p>
          <Link href="/auth" className={cn(bigButtonClass("ink"), "h-[52px] w-full text-[16px] lg:w-auto lg:min-w-[220px] lg:px-8")}>{t("landing.pricing.pilotCta")}</Link>
        </div>
      </Reveal>
      <div className="mt-5 space-y-3 lg:grid lg:grid-cols-3 lg:gap-5 lg:space-y-0">
        <Reveal>
          <div className="card-soft h-full rounded-3xl p-5">
            <h3 className="text-[20px] font-black">{personal.name}</h3>
            <ul className="mt-3 divide-y divide-border">
              {personal.options.map((o) => (
                <li key={o.period} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-[15px] font-bold text-muted-foreground">{o.period}</span>
                  <span className="text-right">
                    <span className="block text-[22px] font-black leading-none">{o.price}</span>
                    {o.save && <span className="mt-1 inline-block rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground">{o.save}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 rounded-xl bg-primary-soft px-3 py-2 text-[13.5px] font-bold text-primary">{personal.hint}</p>
            {featureList(personal.features, false)}
            <Link href="/auth" className={cn(bigButtonClass("dark"), "mt-5 h-[52px] text-[16px]")}>{t("landing.pricing.pilotCta")}</Link>
          </div>
        </Reveal>
        {orgs.map((pl) => (
          <Reveal key={pl.name}>
            <div className={cn("flex h-full flex-col rounded-3xl p-5", pl.badge ? "card-ink" : "card-soft")}>
              <div className="flex items-start justify-between">
                <h3 className="text-[20px] font-black">{pl.name}</h3>
                {pl.badge && <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground">{p.popular}</span>}
              </div>
              <p className="mt-2 text-[34px] font-black leading-none">{pl.price}</p>
              <p className="mt-1.5 text-[14px] font-bold opacity-80">{pl.hint}</p>
              {pl.sub && <p className="mt-1 text-[14px] font-black text-accent">{pl.sub}</p>}
              <p className="mt-4 text-[12px] font-extrabold uppercase tracking-wide opacity-70">{p.forWho}</p>
              <p className="mt-1 text-[15px] font-bold leading-snug">{pl.who}</p>
              {featureList(pl.features, pl.badge)}
              <div className="mt-auto pt-5"><a href={contactHref} className={cn(bigButtonClass(pl.badge ? "light" : "dark"), "h-[52px] text-[16px]")}>{p.contact}</a></div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
export function Faq() {
  const { t, dict } = useI18n();
  const items = dict.landing.faq.items as { q: string; a: string }[];
  return (
    <section id="faq" className="px-5 py-8 lg:mx-auto lg:max-w-[820px] lg:py-14">
      <p className={eyebrow}>{t("landing.faq.eyebrow")}</p>
      <h2 className={h2}>{t("landing.faq.title")}</h2>
      <Accordion type="single" collapsible className="card-soft mt-5 rounded-2xl px-4">
        {items.map((it, i) => (
          <AccordionItem key={i} value={`q${i}`} className="last:border-b-0">
            <AccordionTrigger className="min-h-[60px] text-[16px] font-extrabold hover:no-underline">{it.q}</AccordionTrigger>
            <AccordionContent className="text-[15px] font-semibold leading-relaxed text-muted-foreground">{it.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="px-5 pb-32 pt-6 text-center">
      <Wordmark className="justify-center" />
      <p className="mx-auto mt-3 max-w-xs text-[13px] leading-relaxed text-muted-foreground">{t("landing.footer.tagline")}</p>
      <p className="mt-4 text-[12px] text-muted-foreground">{t("landing.footer.rights")}</p>
      <p className="mt-2 text-[12px]"><Link href="/privacy" className="font-semibold text-primary underline underline-offset-2">{t("landing.footer.privacy")}</Link></p>
    </footer>
  );
}

/** Sticky bottom call-to-action: appears once the hero button has scrolled away. */
export function StickyCta() {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 520);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className={cn("pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center lg:hidden transition-all duration-300", show ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0")} aria-hidden={!show}>
      <div className="pointer-events-auto w-full max-w-[480px] bg-gradient-to-t from-background via-background/95 to-transparent px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
        <Link href="/auth" tabIndex={show ? 0 : -1} className={bigButtonClass("ink")}>{t("nav.start")} <ArrowRight className="h-5 w-5" strokeWidth={3} /></Link>
      </div>
    </div>
  );
}
