"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookMarked, Check, RotateCcw, Volume2 } from "lucide-react";
import { useI18n } from "@/i18n";
import { speak } from "@/lib/speech";
import { useVocab } from "@/lib/vocab";
import { EmptyState, Skeleton } from "@/components/states";
import { ActionBar, BigButton, Bar, SubHeader } from "@/components/m/ui";

export default function VocabReviewPage() {
  const { t } = useI18n();
  const { words, loading } = useVocab();
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [known, setKnown] = useState(0);

  const advance = (k: boolean) => {
    if (k) setKnown((n) => n + 1);
    setFlip(false);
    setI((n) => n + 1);
  };

  return (
    <div>
      <SubHeader title={t("m.wordReview")} href="/app/practice" />
      <div className="px-5 pb-40 pt-5">
        {loading ? (
          <Skeleton className="h-[340px]" />
        ) : words.length === 0 ? (
          <EmptyState icon={BookMarked} title={t("m.noVocab")} text={t("m.noVocabSub")} />
        ) : i >= words.length ? (
          <div className="pt-10 text-center">
            <span className="card-ink mx-auto grid h-24 w-24 place-items-center rounded-full text-5xl">✅</span>
            <h2 className="mt-5 text-[26px] font-bold">{t("m.deckDone")}</h2>
            <p className="mt-1 text-muted-foreground">{t("m.deckDoneSub", { n: words.length })} · {known} {t("m.iKnow").toLowerCase()}</p>
            <ActionBar className="space-y-2.5">
              <BigButton onClick={() => { setI(0); setKnown(0); setFlip(false); }}><RotateCcw className="h-5 w-5" /> {t("lesson.tryAgain")}</BigButton>
              <Link href="/app/practice" className="flex h-14 items-center justify-center rounded-2xl border border-border bg-card text-[16px] font-semibold">{t("m.back")}</Link>
            </ActionBar>
          </div>
        ) : (
          <>
            <Bar value={(i / words.length) * 100} />
            <p className="mt-2 text-right text-[13px] font-semibold text-muted-foreground">{i + 1} / {words.length}</p>
            <AnimatePresence mode="wait">
              <motion.button
                key={i}
                type="button"
                onClick={() => { setFlip((f) => !f); if (!flip) speak(words[i].en); }}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.2 }}
                className={`mt-2 flex h-[340px] w-full flex-col items-center justify-center rounded-[32px] p-6 text-center ${flip ? "border-2 border-primary/30 bg-primary-soft" : "card-ink"}`}
              >
                {flip ? (
                  <>
                    <p className="text-[32px] font-bold leading-tight text-primary">{words[i].kk}</p>
                    {words[i].example && <p className="mt-5 text-[16px] text-foreground/70">“{words[i].example}”</p>}
                  </>
                ) : (
                  <>
                    <p className="text-[36px] font-bold leading-tight">{words[i].en}</p>
                    <span className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[13px]"><Volume2 className="h-4 w-4" /> {t("m.tapFlip")}</span>
                  </>
                )}
              </motion.button>
            </AnimatePresence>
            <ActionBar>
              <div className="flex gap-2.5">
                <BigButton tone="light" onClick={() => advance(false)} className="flex-1">{t("m.again")}</BigButton>
                <BigButton onClick={() => advance(true)} className="flex-1"><Check className="h-5 w-5" /> {t("m.iKnow")}</BigButton>
              </div>
            </ActionBar>
          </>
        )}
      </div>
    </div>
  );
}
