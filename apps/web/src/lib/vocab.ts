"use client";
import { useQueries, useQuery } from "@tanstack/react-query";
import { api } from "./api";
import { queryKeys } from "./session";
import type { VocabItem } from "./types";

/** Vocabulary of the lessons the learner has done (or the first open ones), derived client-side from GET /lessons/:id. */
export function useVocab() {
  const lessons = useQuery({ queryKey: queryKeys.lessons, queryFn: api.lessons });
  const all = lessons.data ?? [];
  const done = all.filter((l) => l.completed);
  const picked = (done.length ? done : all.filter((l) => !l.locked)).slice(0, 8);
  const details = useQueries({
    queries: picked.map((l) => ({ queryKey: queryKeys.lesson(String(l.id)), queryFn: () => api.lesson(String(l.id)) })),
  });
  const loading = lessons.isLoading || details.some((d) => d.isLoading);
  const seen = new Set<string>();
  const words: VocabItem[] = [];
  for (const d of details) for (const v of d.data?.vocabulary ?? []) if (!seen.has(v.en)) { seen.add(v.en); words.push(v); }
  return { words, loading, error: lessons.isError };
}
