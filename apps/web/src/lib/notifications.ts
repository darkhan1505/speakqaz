"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { storage } from "./storage";
import type { Progress } from "./types";

export interface Notif {
  id: string;
  kind: "goal" | "streak" | "done";
  titleKey: string;
  subKey: string;
  vars: Record<string, number>;
}

const key = () => `speakqaz.notifSeen.${new Date().toISOString().slice(0, 10)}`;
const readSeen = (): string[] => {
  try {
    return JSON.parse(window.localStorage.getItem(key()) || "[]");
  } catch {
    return [];
  }
};

/** Local, computed reminders: daily goal, streak at risk, goal completed. Seen state is per day. */
export function useNotifications(progress: Progress | undefined) {
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => {
    setSeen(readSeen()); // eslint-disable-line react-hooks/set-state-in-effect -- localStorage after mount
  }, []);

  const items = useMemo<Notif[]>(() => {
    if (!progress || !storage.getReminder()) return [];
    const goal = storage.getGoal();
    const today = progress.weekly?.length ? progress.weekly[progress.weekly.length - 1].minutes : 0;
    const out: Notif[] = [];
    if (today === 0 && progress.streak > 0)
      out.push({ id: "streak", kind: "streak", titleKey: "m.notifStreak", subKey: "m.notifStreakSub", vars: { n: progress.streak } });
    if (today < goal) out.push({ id: "goal", kind: "goal", titleKey: "m.notifGoal", subKey: "m.notifGoalSub", vars: { n: goal - today } });
    else out.push({ id: "done", kind: "done", titleKey: "m.notifDone", subKey: "m.notifDoneSub", vars: {} });
    return out;
  }, [progress]);

  const unseen = items.filter((i) => !seen.includes(i.id)).length;
  const markSeen = useCallback(() => {
    const ids = items.map((i) => i.id);
    setSeen(ids);
    try {
      window.localStorage.setItem(key(), JSON.stringify(ids));
    } catch {
      /* ignore */
    }
  }, [items]);
  return { items, unseen, markSeen };
}
