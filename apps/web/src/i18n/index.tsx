"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import kk, { type Dict } from "./kk";

export type Lang = "kk";
export type Localized = string | { kk: string } | null | undefined;

const dicts: Record<Lang, Dict> = { kk };

type Vars = Record<string, string | number>;

interface I18nValue {
  lang: Lang;
  /** Translate a dotted key, with optional `{var}` interpolation. Falls back to Kazakh. */
  t: (key: string, vars?: Vars) => string;
  /** Pick the current language from an inline `{kk, ru}` pair. */
  tx: (value: Localized) => string;
  dict: Dict;
}

const I18nContext = createContext<I18nValue | null>(null);

function lookup(dict: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, part) => (acc as Record<string, unknown> | undefined)?.[part], dict);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang: Lang = "kk";

  useEffect(() => {
    document.documentElement.lang = "kk";
  }, []);

  const t = useCallback(
    (key: string, vars?: Vars) => {
      let value = lookup(dicts[lang], key);
      if (value === undefined) value = lookup(dicts.kk, key);
      if (typeof value !== "string") return key;
      if (!vars) return value;
      return Object.keys(vars).reduce((acc, k) => acc.replaceAll(`{${k}}`, String(vars[k])), value);
    },
    [lang],
  );

  const tx = useCallback(
    (value: Localized) => (value == null ? "" : typeof value === "string" ? value : (value[lang] ?? value.kk ?? "")),
    [lang],
  );

  const ctx = useMemo<I18nValue>(() => ({ lang, t, tx, dict: dicts[lang] }), [lang, t, tx]);
  return <I18nContext.Provider value={ctx}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside LanguageProvider");
  return ctx;
}
