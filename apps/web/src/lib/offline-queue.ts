/** Tiny localStorage queue for lesson completions made while offline. */
const KEY = "speakqaz.completeQueue";
const EVT = "speakqaz:queue";

export interface QueuedComplete {
  id: string;
  score: number;
  at: number;
}

export function readQueue(): QueuedComplete[] {
  if (typeof window === "undefined") return [];
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function writeQueue(items: QueuedComplete[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVT));
}

export function enqueueComplete(id: string | number, score: number) {
  const q = readQueue().filter((x) => x.id !== String(id));
  writeQueue([...q, { id: String(id), score, at: Date.now() }]);
}

export const QUEUE_EVENT = EVT;
