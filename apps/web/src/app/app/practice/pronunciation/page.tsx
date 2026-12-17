"use client";

import { useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { track } from "@/lib/track";
import { speak, useRecognizer } from "@/lib/speech";
import { useVocab } from "@/lib/vocab";
import type { PronunciationResult } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EmptyState, Skeleton } from "@/components/states";
import { ActionBar, BigButton, SubHeader } from "@/components/m/ui";

export default function PronunciationPage() {
  const { t } = useI18n();
  const { words, loading } = useVocab();
  const rec = useRecognizer();
  const [i, setI] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const word = words[i % Math.max(words.length, 1)];

  const toggle = () => {
    if (rec.listening) return rec.stop();
    if (!rec.supported) return void toast(t("tutor.noSpeech"));
    setResult(null);
    rec.start(
      async (text) => {
        setBusy(true);
        try {
          setResult(await api.pronunciation(word.en, text));
          track("pronunciation", { source: "words" });
        } catch {
          toast.error(t("tutor.errorText"));
        } finally {
          setBusy(false);
        }
      },
      (e) => e !== "no-speech" && toast(e === "denied" ? t("tutor.micDenied") : t("tutor.noSpeech")),
    );
  };

  return (
    <div>
      <SubHeader title={t("m.pronunciation")} href="/app/practice" />
      <div className="px-5 pb-44 pt-6">
        {loading ? (
          <Skeleton className="h-64" />
        ) : !word ? (
          <EmptyState icon={Volume2} title={t("m.noVocab")} text={t("m.noVocabSub")} />
        ) : (
          <>
            <div className="card-ink rounded-[32px] p-7 text-center">
              <p className="text-[12px] font-semibold uppercase tracking-wider opacity-80">{t("m.sayIt")}</p>
              <p className="mt-3 text-[38px] font-bold leading-tight">{word.en}</p>
              <p className="mt-1 text-[16px] opacity-80">{word.kk}</p>
              <button type="button" onClick={() => speak(word.en)} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-[14px] font-medium"><Volume2 className="h-4 w-4" /> {t("lesson.play")}</button>
            </div>
            <div aria-live="polite" className="mt-5 min-h-[120px]">
              {rec.listening && <p className="text-center text-primary">{rec.interim || t("m.listening")}</p>}
              {busy && <p className="text-center text-muted-foreground">{t("tutor.thinking")}</p>}
              {result && (
                <div className="card-soft rounded-2xl p-4">
                  <p className="text-[15px] font-semibold">{t("tutor.pronScore")}: <span className="text-primary">{result.score}%</span></p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {result.wordFeedback.map((w, k) => (
                      <span key={k} className={cn("rounded-full px-3 py-1 text-[14px] font-medium", w.ok ? "bg-success-soft text-success" : "bg-destructive/10 text-destructive")}>{w.word}</span>
                    ))}
                  </div>
                  {result.wordFeedback.filter((w) => !w.ok && w.hintKk).map((w, k) => <p key={k} className="mt-2 text-[13px] text-muted-foreground">{w.hintKk}</p>)}
                </div>
              )}
            </div>
          </>
        )}
      </div>
      {word && (
        <ActionBar>
          <div className="flex gap-2.5">
            <BigButton tone={rec.listening ? "danger" : "primary"} onClick={toggle} disabled={busy} className="flex-[1.4]">
              {rec.listening ? <Square className="h-5 w-5" fill="currentColor" /> : <Mic className="h-5 w-5" />} {rec.listening ? t("tutor.micStop") : t("m.sayIt")}
            </BigButton>
            <BigButton tone="light" onClick={() => { setResult(null); setI((n) => n + 1); }} className="flex-1">{t("m.next")}</BigButton>
          </div>
        </ActionBar>
      )}
    </div>
  );
}
