"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Minimal typings for the (prefixed) Web Speech API. */
interface SRAlternative { transcript: string }
interface SRResult { isFinal: boolean; 0: SRAlternative; 1?: SRAlternative; 2?: SRAlternative; length: number }
interface SREvent { resultIndex: number; results: ArrayLike<SRResult> }
interface SRErrorEvent { error: string }
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: SRErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SRCtor = new () => SpeechRecognitionLike;

function getCtor(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export type RecognizerError = "denied" | "no-speech" | "no-mic" | "lang" | "other";

/** Tunables for slow speech with long pauses. */
export const SILENCE_AFTER_SPEECH_MS = 6000; // auto-stop after this much silence once something was recognised
export const SILENCE_AT_START_MS = 10000; // auto-stop if nothing at all was said
export const MAX_RECORDING_MS = 45000; // hard limit of one recording

/**
 * Speech-to-text via the browser Web Speech API (en-US), built for slow speakers:
 * - continuous + interim results + 3 alternatives;
 * - when the browser ends recognition by itself (short pause, Android Chrome ignores `continuous`),
 *   it is silently restarted and the text is concatenated;
 * - the recording stops only on stop() ("Дайын"), after 6 s of silence following speech,
 *   after 10 s with no speech at all, or at 45 s.
 * The browser's own start/stop beep (Android Chrome) cannot be switched off from a web page.
 */
export function useRecognizer() {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [seconds, setSeconds] = useState(0);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const abortRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSupported(!!getCtor()); // eslint-disable-line react-hooks/set-state-in-effect -- browser capability check after mount
    return () => abortRef.current?.();
  }, []);

  const start = useCallback((onFinal: (text: string, alternatives: string[]) => void, onError?: (e: RecognizerError) => void, lang = "en-US") => {
    const Ctor = getCtor();
    if (!Ctor) return false;
    let acc = ""; // text finalised so far (across restarts)
    let live = ""; // current interim part
    let alts: string[] = [];
    let userStopped = false;
    let finished = false;
    let fatal: RecognizerError | null = null;
    const startedAt = Date.now();
    let lastSpeechAt = 0;
    let tick: ReturnType<typeof setInterval> | null = null;
    let restartTimer: ReturnType<typeof setTimeout> | null = null;

    const full = () => `${acc} ${live}`.replace(/\s+/g, " ").trim();
    const finish = () => {
      if (finished) return;
      finished = true;
      if (tick) clearInterval(tick);
      if (restartTimer) clearTimeout(restartTimer);
      recRef.current = null;
      stopRef.current = null;
      abortRef.current = null;
      setListening(false);
      setInterim("");
      setSeconds(0);
      const text = full();
      if (fatal) onError?.(fatal);
      else if (text) onFinal(text, alts);
      else if (!userStopped || Date.now() - startedAt > 1500) onError?.("no-speech");
    };

    const launch = () => {
      if (finished) return;
      const rec = new Ctor();
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = true;
      rec.maxAlternatives = 3;
      rec.onresult = (e) => {
        lastSpeechAt = Date.now();
        live = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            acc = `${acc} ${r[0].transcript}`.trim();
            alts = [r[1]?.transcript, r[2]?.transcript].filter((x): x is string => !!x && x.trim().length > 0);
          } else live += r[0].transcript;
        }
        setInterim(full());
      };
      rec.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") fatal = "denied";
        else if (e.error === "audio-capture") fatal = "no-mic";
        else if (e.error === "language-not-supported") fatal = "lang";
        else if (e.error === "network") fatal = "other";
        // "no-speech" and "aborted" are normal in continuous mode: onend follows and we restart
      };
      rec.onend = () => {
        recRef.current = null;
        if (!live) {
          /* nothing pending */
        } else {
          // an interim chunk the browser never finalised: keep it
          acc = `${acc} ${live}`.trim();
          live = "";
        }
        if (userStopped || fatal || Date.now() - startedAt >= MAX_RECORDING_MS) return finish();
        // the browser stopped by itself (pause): restart silently and keep the text
        restartTimer = setTimeout(() => {
          try {
            launch();
          } catch {
            restartTimer = setTimeout(() => {
              try {
                launch();
              } catch {
                finish();
              }
            }, 300);
          }
        }, 120);
      };
      rec.start();
      recRef.current = rec;
    };

    const stopNow = () => {
      userStopped = true;
      try {
        recRef.current?.stop();
      } catch {
        /* ignore */
      }
      if (!recRef.current) finish();
    };
    stopRef.current = stopNow;
    abortRef.current = () => {
      finished = true;
      if (tick) clearInterval(tick);
      if (restartTimer) clearTimeout(restartTimer);
      try {
        recRef.current?.abort();
      } catch {
        /* ignore */
      }
    };

    try {
      launch();
    } catch {
      return false;
    }
    setListening(true);
    setInterim("");
    setSeconds(0);
    tick = setInterval(() => {
      const now = Date.now();
      setSeconds(Math.floor((now - startedAt) / 1000));
      const hasText = !!full();
      if (now - startedAt >= MAX_RECORDING_MS) stopNow();
      else if (hasText && lastSpeechAt && now - lastSpeechAt >= SILENCE_AFTER_SPEECH_MS) stopNow();
      else if (!hasText && now - startedAt >= SILENCE_AT_START_MS) stopNow();
    }, 250);
    return true;
  }, []);

  const stop = useCallback(() => stopRef.current?.(), []);
  return { supported, listening, interim, seconds, start, stop };
}
export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** Read text aloud (en-US) using speechSynthesis. */
export function speak(text: string) {
  if (!ttsSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.92;
    u.pitch = 1.1;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("en"));
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

export function stopSpeaking() {
  if (ttsSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
}
