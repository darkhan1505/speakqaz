"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUp, Keyboard, Mic, Plus, Sparkles, Square, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import { queryKeys } from "@/lib/session";
import { track } from "@/lib/track";
import { Paywall } from "@/components/app/paywall";
import { speak, stopSpeaking, ttsSupported, useRecognizer } from "@/lib/speech";
import type { Correction, PronunciationResult } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ErrorState } from "@/components/states";
import { AidosFull, AidosBadge } from "@/components/aidos";
import { BigButton } from "@/components/m/ui";
import { Sheet } from "@/components/m/sheet";

interface Message {
  id: number;
  role: "ai" | "user";
  text: string;
  correction?: Correction | null;
  tips?: string[];
  kk?: string;
  hint?: string;
  praise?: string;
  quick?: string[];
  help?: boolean;
  answer?: boolean;
}

const topics = ["intro", "family", "school", "cafe", "travel"] as const;
type Topic = (typeof topics)[number];
const waveHeights = [0.35, 0.7, 1, 0.55, 0.85, 0.45, 0.95, 0.6, 0.3, 0.75, 0.5, 0.9];

function Waveform() {
  return (
    <div className="flex h-8 items-center justify-center gap-[3px]" aria-hidden="true">
      {waveHeights.map((h, i) => (
        <span key={i} className="w-[3px] rounded-full bg-primary" style={{ height: `${10 + h * 20}px`, animation: `sq-wave 1s ease-in-out ${i * 0.07}s infinite` }} />
      ))}
    </div>
  );
}

function PronunciationCheck({ target, canRecord }: { target: string; canRecord: boolean }) {
  const { t } = useI18n();
  const rec = useRecognizer();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [heard, setHeard] = useState("");
  const toggle = () => {
    if (rec.listening) return rec.stop();
    setResult(null);
    rec.start(
      async (text) => {
        setHeard(text);
        setBusy(true);
        try {
          setResult(await api.pronunciation(target, text));
          track("pronunciation", { source: "tutor" });
        } catch {
          toast.error(t("tutor.errorText"));
        } finally {
          setBusy(false);
        }
      },
      (e) => toast(e === "denied" ? t("tutor.micDenied") : t("tutor.noSpeech")),
    );
  };
  if (!canRecord) return null;
  return (
    <div className="mt-4">
      <BigButton tone={rec.listening ? "danger" : "light"} onClick={toggle} disabled={busy} className="h-12 text-[15px]">
        {rec.listening ? <Square className="h-4 w-4" fill="currentColor" /> : <Mic className="h-4 w-4" />}
        {rec.listening ? t("tutor.micStop") : t("tutor.pronounce")}
      </BigButton>
      {rec.listening && <p className="mt-2 text-center text-[13px] text-primary">{rec.interim || t("tutor.recording")}</p>}
      {result && (
        <div className="mt-3 rounded-2xl bg-background p-3" aria-live="polite">
          <p className="text-[14px] font-semibold">{t("tutor.pronScore")}: <span className="text-primary">{result.score}%</span></p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {result.wordFeedback.map((w, i) => (
              <span key={`${w.word}-${i}`} className={cn("rounded-full px-3 py-1 text-[13.5px] font-medium", w.ok ? "bg-success-soft text-success" : "bg-destructive/10 text-destructive")}>{w.word}</span>
            ))}
          </div>
          {result.wordFeedback.filter((w) => !w.ok && w.hintKk).map((w, i) => <p key={i} className="mt-1.5 text-[12.5px] text-muted-foreground">{w.hintKk}</p>)}
          {heard && <p className="mt-1.5 text-[12px] text-muted-foreground">{t("tutor.heard")}: “{heard}”</p>}
        </div>
      )}
    </div>
  );
}

function Bubble({ message, onCorrection, onRepeat }: { message: Message; onCorrection: (m: Message) => void; onRepeat: () => void }) {
  const { t } = useI18n();
  const user = message.role === "user";
  if (message.answer) {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="flex flex-col items-start">
        <div className="max-w-[88%] rounded-3xl rounded-bl-lg border border-primary/30 bg-primary-soft px-4 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-primary">{t("tutor.aidosAnswer")}</p>
          <p className="mt-1 text-[16.5px] leading-snug text-foreground">{message.text}</p>
        </div>
      </motion.div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className={cn("flex flex-col gap-1.5", user ? "items-end" : "items-start")}>
      <div className={cn("max-w-[82%] rounded-3xl px-4 py-3 text-[17px] leading-snug", user ? "rounded-br-lg bg-primary font-bold text-primary-foreground shadow-soft" : "card-soft rounded-bl-lg font-bold")}>{message.text}</div>
      {message.kk && <p className="max-w-[82%] px-2 text-[14px] leading-snug text-muted-foreground">{message.kk}</p>}
      {message.hint && (
        <div className="max-w-[82%] rounded-2xl border border-primary/30 bg-primary-soft px-3.5 py-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-primary">{t("tutor.sayItLikeThis")}</p>
          <p className="mt-0.5 text-[16px] font-bold">{message.hint}</p>
        </div>
      )}
      {message.praise && <p className="px-2 text-[14px] font-extrabold text-success">{message.praise}</p>}
      {message.correction && message.help && (
        <div className="w-full max-w-[88%] rounded-2xl border border-primary/40 bg-primary-soft p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary"><Sparkles className="h-3.5 w-3.5" /> {t("tutor.helpTitle")}</p>
          <p className="mt-2 text-[24px] font-extrabold leading-snug">{message.correction.corrected}</p>
          {message.correction.translationKz && <p className="mt-1 text-[15px] text-foreground/80">{message.correction.translationKz}</p>}
          {message.correction.readingKz && (
            <p className="mt-2 text-[14px] text-muted-foreground"><span className="font-bold">{t("tutor.reading")}:</span> <span className="text-[17px] font-bold text-foreground">{message.correction.readingKz}</span></p>
          )}
          {message.correction.explanationKk && <p className="mt-2 text-[14.5px] leading-snug text-foreground/80">{message.correction.explanationKk}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => speak(message.correction!.corrected)} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[13.5px] font-bold"><Volume2 className="h-4 w-4" /> {t("tutor.listenCorrect")}</button>
            <button type="button" onClick={onRepeat} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-3.5 text-[13.5px] font-bold text-primary-foreground"><Mic className="h-4 w-4" /> {t("tutor.repeat")}</button>
          </div>
        </div>
      )}
      {message.correction && !message.help && (
        <div className="w-full max-w-[88%] rounded-2xl border border-accent/50 bg-accent-soft p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-accent-foreground/70"><Sparkles className="h-3.5 w-3.5 text-accent" /> {t("tutor.correctionTitle")}</p>
          {message.correction.original && message.correction.type !== "unclear" && (
            <p className="mt-2 text-[14px] text-muted-foreground line-through decoration-destructive/60">{message.correction.original}</p>
          )}
          {message.correction.corrected && <p className="mt-0.5 text-[21px] font-extrabold leading-snug">{message.correction.corrected}</p>}
          <p className="mt-2 text-[14.5px] leading-snug text-foreground/80">{message.correction.explanationKk}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {message.correction.corrected && (
              <button type="button" onClick={() => speak(message.correction!.corrected)} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-[13.5px] font-bold"><Volume2 className="h-4 w-4" /> {t("tutor.listenCorrect")}</button>
            )}
            <button type="button" onClick={onRepeat} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-3.5 text-[13.5px] font-bold text-primary-foreground"><Mic className="h-4 w-4" /> {t("tutor.repeat")}</button>
            {message.correction.corrected && (
              <button type="button" onClick={() => onCorrection(message)} className="inline-flex h-10 items-center rounded-full px-2 text-[13px] font-semibold text-primary underline-offset-2 hover:underline">{t("tutor.checkPron")}</button>
            )}
          </div>
        </div>
      )}
      {message.tips && message.tips.length > 0 && (
        <div className="max-w-[82%] rounded-2xl bg-secondary px-3.5 py-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{t("tutor.pronTips")}</p>
          <ul className="mt-1 space-y-0.5 text-[13px] leading-snug text-foreground/75">{message.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
        </div>
      )}
    </motion.div>
  );
}

function SpeakInner() {
  const { t } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const initial = (topics as readonly string[]).includes(params.get("topic") ?? "") ? (params.get("topic") as Topic) : "intro";
  const [topic, setTopic] = useState<Topic>(initial);
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | number | null>(null);
  const [starting, setStarting] = useState(true);
  const [startError, setStartError] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [value, setValue] = useState("");
  const [typing, setTyping] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [canSpeak, setCanSpeak] = useState(false);
  const [sheet, setSheet] = useState<Message | null>(null);
  const [paywall, setPaywall] = useState<{ resetAt?: string } | null>(null);
  const [pending, setPending] = useState<{ text: string; alts: string[]; auto: boolean; lang: "en" | "kk" } | null>(null);
  const [micLang, setMicLang] = useState<"en" | "kk">("en");
  const pendingInput = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const quota = useQuery({ queryKey: queryKeys.quota, queryFn: api.quota });
  const left = quota.data ? Math.max(0, quota.data.limit - quota.data.used) : null;
  const idRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const voiceRef = useRef(true);
  const reqRef = useRef(0);
  const pressRef = useRef(0);
  const rec = useRecognizer();

  useEffect(() => {
    voiceRef.current = voiceOn;
    if (!voiceOn) stopSpeaking();
  }, [voiceOn]);
  useEffect(() => {
    setCanSpeak(ttsSupported()); // eslint-disable-line react-hooks/set-state-in-effect -- capability check after mount
    return () => stopSpeaking();
  }, []);

  const push = useCallback((m: Omit<Message, "id">) => {
    const id = ++idRef.current;
    setMessages((prev) => [...prev, { ...m, id }]);
    return id;
  }, []);

  const begin = useCallback(
    async (next: Topic) => {
      stopSpeaking();
      const mine = ++reqRef.current;
      setTopic(next);
      setMessages([]);
      setSessionId(null);
      setStartError(false);
      setStarting(true);
      setValue("");
      try {
        const s = await api.startTutor(next);
        if (mine !== reqRef.current) return;
        setSessionId(s.id);
        push({ role: "ai", text: s.greeting });
        if (voiceRef.current) speak(s.greeting);
      } catch {
        if (mine === reqRef.current) setStartError(true);
      } finally {
        if (mine === reqRef.current) setStarting(false);
      }
    },
    [push],
  );
  useEffect(() => {
    begin(initial); // eslint-disable-line react-hooks/set-state-in-effect -- start the first session on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [begin]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, thinking, rec.listening]);

  const send = useCallback(
    async (raw: string, source: "voice" | "keyboard" = "keyboard", alternatives: string[] = [], lang: "en" | "kk" = "en") => {
      const text = raw.trim();
      if (!text || thinking || sessionId === null) return;
      setValue("");
      const userId = push({ role: "user", text });
      setThinking(true);
      try {
        const res = await api.sendTutorMessage(sessionId, text, { source, alternatives, lang });
        qc.invalidateQueries({ queryKey: queryKeys.quota });
        const tips = Array.isArray(res.pronunciationTips) ? res.pronunciationTips : res.pronunciationTips ? [res.pronunciationTips] : [];
        setMessages((prev) => prev.map((m) => (m.id === userId ? { ...m, correction: res.correction, praise: res.praiseKz, help: res.mode === "help" } : m)));
        if (res.intent === "question_to_aidos" && res.answerKz) push({ role: "ai", text: res.answerKz, answer: true });
        push({ role: "ai", text: res.reply, tips, kk: res.replyKk, hint: res.hintEn, quick: res.quickReplies });
        if (voiceRef.current) speak(res.correction?.corrected && res.askRepeat ? `${res.correction.corrected}. ${res.reply}` : res.reply);
      } catch (e) {
        if (e instanceof ApiError && e.status === 429 && e.code === "QUOTA") {
          // the message was not answered: drop it from the thread and show the paywall
          setMessages((prev) => prev.filter((m) => m.id !== userId));
          setPaywall({ resetAt: typeof e.data?.resetAt === "string" ? e.data.resetAt : quota.data?.resetAt });
          qc.invalidateQueries({ queryKey: queryKeys.quota });
        } else toast.error(t("tutor.errorText"));
      } finally {
        setThinking(false);
      }
    },
    [push, sessionId, t, thinking, qc, quota.data?.resetAt],
  );

  const micError = (e: "denied" | "no-speech" | "no-mic" | "lang" | "other") => {
    if (e === "lang") { toast(t("tutor.kkNoVoice")); setMicLang("en"); setTyping(true); return; }
    if (e === "denied") { toast(t("tutor.allowMic")); setTyping(true); }
    else if (e === "no-mic") { toast(t("tutor.noMic")); setTyping(true); }
    else if (e === "no-speech") toast(t("tutor.noVoice"));
    else toast(t("tutor.micFail"));
  };
  const startListening = (lang: "en" | "kk" = micLang) => {
    if (thinking || sessionId === null || pending) return;
    if (!rec.supported) {
      toast(t("tutor.noSpeech"));
      setTyping(true);
      return;
    }
    stopSpeaking();
    rec.start((text, alts) => setPending({ text, alts, auto: true, lang }), micError, lang === "kk" ? "kk-KZ" : "en-US");
  };
  // Main mode: tap to start, tap again (or "Дайын") to stop. Holding the button also works: release after a long press stops.  // Hold-to-talk: press & hold, release to stop. A short tap toggles (tap to start, tap to stop).
  const onDown = () => {
    if (rec.listening) return rec.stop();
    pressRef.current = Date.now();
    startListening();
  };
  const onUp = () => {
    if (rec.listening && pressRef.current && Date.now() - pressRef.current > 1500) rec.stop();
    pressRef.current = 0;
  };

  // 2 seconds to fix the recognised text before it is sent
  useEffect(() => {
    if (!pending?.auto) return;
    const id = window.setTimeout(() => {
      setPending(null);
      void send(pending.text, "voice", pending.alts, pending.lang);
    }, 3000);
    return () => window.clearTimeout(id);
  }, [pending, send]);
  const editPending = () => {
    if (!pending) return;
    setPending({ ...pending, auto: false });
    window.setTimeout(() => pendingInput.current?.focus(), 0);
  };
  const sendPendingNow = () => {
    if (!pending) return;
    const p = pending;
    setPending(null);
    void send(p.text, p.alts.length || p.lang === "kk" ? "voice" : "keyboard", p.alts, p.lang);
  };
  const lastAi = [...messages].reverse().find((m) => m.role === "ai");
  const quick = !thinking && !pending && !rec.listening && lastAi?.quick?.length ? lastAi.quick : [];

  const busy = thinking || rec.listening || !!pending;
  const disabled = thinking || starting || startError;

  return (
    <div className="flex h-dvh flex-col">
      <header className="z-10 bg-background/95 pt-safe shadow-[0_6px_16px_-12px_#0a2a2840] backdrop-blur-xl">
        <div className="flex h-16 items-center gap-1 px-2">
          <button type="button" aria-label={t("m.back")} onClick={() => router.push("/app/practice")} className="grid h-11 w-11 place-items-center rounded-full active:bg-secondary"><ArrowLeft className="h-5 w-5" /></button>
          <AidosBadge size={42} mood={thinking ? "think" : "happy"} online />
          <div className="ml-1 min-w-0 flex-1">
            <h1 className="text-[17px] font-black leading-tight">Айдос</h1>
            <p aria-live="polite" className={cn("truncate text-[12.5px] font-bold leading-tight", left === 0 ? "text-destructive" : "text-muted-foreground")}>{left !== null ? t("quota.left", { n: left }) : t("tutor.online")}</p>
          </div>
          {canSpeak && (
            <button type="button" onClick={() => setVoiceOn((v) => !v)} aria-pressed={voiceOn} aria-label={t(voiceOn ? "m.ttsOn" : "m.ttsOff")} className="grid h-11 w-11 place-items-center rounded-full active:bg-secondary">
              {voiceOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5 text-muted-foreground" />}
            </button>
          )}
          <button type="button" onClick={() => begin(topic)} aria-label={t("tutor.newChat")} className="grid h-11 w-11 place-items-center rounded-full active:bg-secondary"><Plus className="h-5 w-5" /></button>
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2.5" role="group" aria-label={t("tutor.topicsTitle")}>
          {topics.map((id) => (
            <button key={id} type="button" aria-pressed={id === topic} onClick={() => begin(id)} className={cn("h-10 shrink-0 rounded-full px-4 text-[14px] font-extrabold", id === topic ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground/75")}>
              {t(`tutor.topics.${id}`)}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite" aria-label={t("tutor.title")}>
        {startError ? (
          <ErrorState message={t("tutor.startError")} onRetry={() => begin(topic)} className="border-0 bg-transparent" />
        ) : (
          <>
            {starting && messages.length === 0 && <p className="py-10 text-center text-[14px] text-muted-foreground">{t("common.loadingDemo")}</p>}
            {messages.map((m) => <Bubble key={m.id} message={m} onCorrection={setSheet} onRepeat={() => { setMicLang("en"); startListening("en"); }} />)}
            {messages.length <= 1 && !starting && !thinking && !rec.listening && (
              <div className="flex flex-col items-center px-6 pt-8 text-center">
                <AidosFull mood="hi" className="h-60 w-auto" />
                <p className="mt-3 text-[18px] font-black">{t("m.aidosTitle")}</p>
                <p className="mt-1 text-[15px] font-semibold leading-snug text-muted-foreground">{t("m.aidosText")}</p>
              </div>
            )}
            {thinking && (
              <div className="flex" role="status" aria-label={t("tutor.thinking")}>
                <div className="card-soft flex items-center gap-1.5 rounded-3xl rounded-bl-lg px-4 py-4">
                  {[0, 1, 2].map((i) => <span key={i} className="h-2 w-2 rounded-full bg-muted-foreground/60" style={{ animation: `sq-wave 1.1s ease-in-out ${i * 0.15}s infinite` }} />)}
                </div>
              </div>
            )}
          </>
        )}
        <div ref={endRef} />
      </div>

      <div className="rounded-t-[28px] border-t border-border bg-card px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        {quick.length > 0 && (
          <div className="mb-3 flex flex-wrap justify-center gap-2" role="group" aria-label="Quick replies">
            {quick.map((q) => (
              <button key={q} type="button" onClick={() => void send(q, "keyboard")} className="h-11 rounded-full border-2 border-primary/30 bg-primary-soft px-5 text-[15px] font-extrabold text-primary active:scale-95">{q}</button>
            ))}
          </div>
        )}
        {pending ? (
          <div className="space-y-3" aria-live="polite">
            <div className="relative overflow-hidden rounded-2xl border-2 border-primary/30 bg-primary-soft">
              <input
                ref={pendingInput}
                value={pending.text}
                onChange={(e) => setPending({ text: e.target.value, alts: [], auto: false, lang: pending.lang })}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sendPendingNow(); } }}
                lang="en" autoComplete="off" aria-label={t("tutor.placeholder")}
                className="h-14 w-full bg-transparent px-4 text-[17px] font-bold text-primary outline-none"
              />
              {pending.auto && <motion.div className="absolute bottom-0 left-0 h-1 bg-primary" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 3, ease: "linear" }} />}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={editPending} className="h-12 flex-1 rounded-full border border-border bg-card text-[15px] font-bold">{t("tutor.edit")}</button>
              <button type="button" onClick={sendPendingNow} disabled={!pending.text.trim()} className="h-12 flex-1 rounded-full bg-primary text-[15px] font-bold text-primary-foreground disabled:opacity-40">{pending.auto ? t("tutor.sendNow") + " ↑" : t("tutor.sendNow")}</button>
            </div>
          </div>
        ) : typing ? (
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); send(value); }}>
            <button type="button" onClick={() => setTyping(false)} aria-label={t("m.closeKeyboard")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary-soft text-primary"><Mic className="h-5 w-5" /></button>
            <input value={value} onChange={(e) => setValue(e.target.value)} disabled={busy || disabled} placeholder={t("tutor.placeholder")} aria-label={t("tutor.placeholder")} lang="en" autoComplete="off" autoFocus className="h-12 min-w-0 flex-1 rounded-full border border-border bg-card px-4 text-[16px] outline-none focus:border-primary" />
            <button type="submit" disabled={busy || !value.trim()} aria-label={t("tutor.send")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-30"><ArrowUp className="h-5 w-5" /></button>
          </form>
        ) : (
          <div className="flex items-center justify-between">
            <div role="group" aria-label={t("tutor.langLabel")} className="flex w-14 flex-col gap-1">
              {(["en", "kk"] as const).map((l) => (
                <button key={l} type="button" aria-pressed={micLang === l} disabled={rec.listening} onClick={() => setMicLang(l)} className={cn("h-9 rounded-full text-[13px] font-extrabold", micLang === l ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground/70")}>{t(l === "en" ? "tutor.langEn" : "tutor.langKk")}</button>
              ))}
            </div>
            <div className="flex flex-col items-center">
              {rec.listening && (
                <p aria-live="polite" className="mb-2 min-h-[44px] max-w-[260px] text-center text-[16px] font-semibold leading-snug text-muted-foreground">{rec.interim || "…"}</p>
              )}
              <div className="relative grid h-[84px] w-[84px] place-items-center">
                {rec.listening && (
                  <>
                    <span className="absolute inset-0 rounded-full bg-primary/25" style={{ animation: "sq-pulse-ring 1.6s ease-out infinite" }} />
                    <span className="absolute inset-0 rounded-full bg-primary/20" style={{ animation: "sq-pulse-ring 1.6s ease-out 0.5s infinite" }} />
                  </>
                )}
                <motion.button
                  type="button"
                  disabled={disabled}
                  onPointerDown={(e) => { e.preventDefault(); onDown(); }}
                  onPointerUp={onUp}
                  onPointerCancel={onUp}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) { if (rec.listening) rec.stop(); else startListening(); } } }}
                  whileTap={{ scale: 0.92 }}
                  animate={!rec.listening && !disabled ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                  transition={!rec.listening ? { repeat: Infinity, duration: 2.4 } : undefined}
                  aria-label={t(rec.listening ? "tutor.micStop" : "tutor.micStart")}
                  className={cn("relative grid h-[80px] w-[80px] touch-none select-none place-items-center rounded-full text-white", rec.listening ? "bg-destructive" : "bg-accent text-accent-foreground [--press:36_90%_32%] shadow-[0_5px_0_0_hsl(36_90%_32%)]", disabled && "opacity-50")}
                >
                  {rec.listening ? <Square className="h-7 w-7" fill="currentColor" /> : <Mic className="h-9 w-9" />}
                </motion.button>
              </div>
              <div className="mt-1 h-6 text-center text-[13px] text-muted-foreground">
                {rec.listening ? (
                  <span className="font-bold text-destructive">{Math.floor(rec.seconds / 60)}:{String(rec.seconds % 60).padStart(2, "0")}</span>
                ) : thinking ? t("tutor.thinking") : t("tutor.tapHint")}
              </div>
              {rec.listening && (
                <>
                  <p className="mt-1 text-center text-[14px] font-bold text-foreground/80">{t("tutor.listening")}</p>
                  <button type="button" onClick={() => rec.stop()} className="mt-2 h-12 rounded-full bg-primary px-8 text-[16px] font-extrabold text-primary-foreground">{t("tutor.doneBtn")}</button>
                </>
              )}
            </div>
            <button type="button" onClick={() => setTyping(true)} aria-label={t("m.typeMessage")} className="grid h-12 w-12 place-items-center rounded-full border border-border bg-card"><Keyboard className="h-5 w-5" /></button>
          </div>
        )}
      </div>

      <Paywall open={!!paywall} onClose={() => setPaywall(null)} resetAt={paywall?.resetAt} proLimit={undefined} />
      <Sheet open={!!sheet?.correction} onClose={() => setSheet(null)} label={t("tutor.correctionTitle")}>
        {sheet?.correction && (
          <>
            <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-accent-foreground/70"><Sparkles className="h-4 w-4 text-accent" /> {t("tutor.correctionTitle")}</p>
            <p className="mt-3 text-[16px] text-muted-foreground line-through decoration-destructive/60">{sheet.correction.original}</p>
            <p className="mt-1 text-[22px] font-bold leading-snug"><span className="sr-only">{t("tutor.better")}: </span>{sheet.correction.corrected}</p>
            <div className="mt-3 rounded-2xl bg-background p-3.5">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">{t("tutor.because")}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-foreground/80">{sheet.correction.explanationKk}</p>
            </div>
            <PronunciationCheck target={sheet.correction.corrected} canRecord={rec.supported} />
            <BigButton className="mt-3" onClick={() => setSheet(null)}>{t("m.gotIt")}</BigButton>
          </>
        )}
      </Sheet>
    </div>
  );
}

export default function SpeakPage() {
  return (
    <Suspense>
      <SpeakInner />
    </Suspense>
  );
}
