"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { BookMarked, ChevronRight, ClipboardCheck, Mic, Sparkles, Volume2 } from "lucide-react";
import { useI18n } from "@/i18n";
import { AidosBadge } from "@/components/aidos";
import { bigButtonClass } from "@/components/m/ui";

const topics = ["intro", "family", "school", "cafe", "travel"] as const;

function Row({ href, icon: Icon, title, sub }: { href: string; icon: ComponentType<{ className?: string }>; title: string; sub: string }) {
  return (
    <Link href={href} className="card-soft flex min-h-[72px] items-center gap-3.5 rounded-2xl p-3.5 active:bg-secondary">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-secondary text-foreground"><Icon className="h-6 w-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold">{title}</span>
        <span className="block text-[13px] leading-snug text-muted-foreground">{sub}</span>
      </span>
      <ChevronRight className="h-5 w-5 text-muted-foreground" />
    </Link>
  );
}

export default function PracticePage() {
  const { t } = useI18n();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-bold tracking-tight">{t("m.practiceTitle")}</h1>
        <p className="mt-1 text-[14px] text-muted-foreground">{t("m.practiceSub")}</p>
      </div>

      <section className="card-ink rounded-3xl p-5">
        <div className="flex items-center gap-3.5">
          <AidosBadge size={60} mood="happy" online />
          <div>
            <p className="text-[12px] font-extrabold uppercase tracking-[0.08em] text-[hsl(42_100%_68%)]">{t("m.aiTutor")}</p>
            <h2 className="text-[20px] font-semibold leading-tight">{t("m.aidosTitle")}</h2>
          </div>
        </div>
        <p className="mt-3 text-[14px] leading-snug opacity-80">{t("m.aidosText")}</p>
        <p className="mt-4 text-[12px] font-semibold opacity-80">{t("m.pickTopic")}</p>
        <div className="no-scrollbar -mx-5 mt-2 flex gap-2 overflow-x-auto px-5">
          {topics.map((id) => (
            <Link key={id} href={`/app/speak?topic=${id}`} className="flex h-11 shrink-0 items-center rounded-full bg-white/15 px-4 text-[15px] font-bold active:bg-white/25">{t(`tutor.topics.${id}`)}</Link>
          ))}
        </div>
        <Link href="/app/speak" className={`${bigButtonClass("ink")} mt-4`}>
          <Mic className="h-5 w-5" /> {t("tutor.micStart")}
        </Link>
      </section>

      <section>
        <h2 className="mb-2.5 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("m.words")}</h2>
        <div className="space-y-2.5">
          <Row href="/app/practice/vocab" icon={BookMarked} title={t("m.wordReview")} sub={t("m.wordReviewSub")} />
          <Row href="/app/practice/pronunciation" icon={Volume2} title={t("m.pronunciation")} sub={t("m.pronunciationSub")} />
        </div>
      </section>
      <section>
        <h2 className="mb-2.5 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("m.grammar")}</h2>
        <Row href="/app/practice/grammar" icon={Sparkles} title={t("m.grammarTips")} sub={t("m.grammarTipsSub")} />
      </section>
      <section>
        <h2 className="mb-2.5 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{t("m.level")}</h2>
        <Row href="/test" icon={ClipboardCheck} title={t("m.levelTest")} sub={t("m.levelTestSub")} />
      </section>
    </div>
  );
}
