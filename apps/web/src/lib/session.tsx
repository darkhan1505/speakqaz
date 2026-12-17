"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, tokenStore } from "./api";

export const queryKeys = {
  me: ["me"] as const,
  lessons: ["lessons"] as const,
  lesson: (id: string) => ["lesson", id] as const,
  progress: ["progress"] as const,
  report: ["report"] as const,
  quota: ["quota"] as const,
  league: ["league"] as const,
  friends: ["friends"] as const,
  friendBoard: ["friendBoard"] as const,
  referral: ["referral"] as const,
  classes: ["classes"] as const,
  plans: ["plans"] as const,
};

/** Returns true once we've verified (client-side) that a token exists. Redirects to /auth otherwise. */
export function useRequireAuth(): boolean {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!tokenStore.get()) router.replace("/auth");
    else setReady(true); // eslint-disable-line react-hooks/set-state-in-effect -- token lives in localStorage
  }, [router]);
  return ready;
}

export function useMe(enabled = true) {
  return useQuery({ queryKey: queryKeys.me, queryFn: api.me, enabled, staleTime: 30_000 });
}

export function useLogout() {
  const router = useRouter();
  const qc = useQueryClient();
  return () => {
    tokenStore.clear();
    qc.clear();
    router.push("/");
  };
}
