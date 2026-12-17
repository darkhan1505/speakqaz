"use client";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CloudOff } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { api, ApiError } from "@/lib/api";
import { QUEUE_EVENT, readQueue, writeQueue } from "@/lib/offline-queue";
import { queryKeys } from "@/lib/session";

/** Service worker is on in production builds; in dev opt in with localStorage['speakqaz.sw']='1'.
 *  Kill switch: NEXT_PUBLIC_DISABLE_SW=1 (also unregisters an existing worker). */
function swEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_DISABLE_SW === "1") return false;
  if (process.env.NODE_ENV === "production") return true;
  try {
    return window.localStorage.getItem("speakqaz.sw") === "1";
  } catch {
    return false;
  }
}

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}
export function useOnline(): boolean {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
}

function subscribeQueue(cb: () => void) {
  window.addEventListener(QUEUE_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(QUEUE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
function useQueueSize(): number {
  const raw = useSyncExternalStore(subscribeQueue, () => String(readQueue().length), () => "0");
  return Number(raw);
}

/** Registers the service worker, flushes queued lesson completions when online, shows the 'Офлайн' banner. */
export function Pwa() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const online = useOnline();
  const queued = useQueueSize();

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (swEnabled()) navigator.serviceWorker.register("/sw.js").catch(() => {});
    else navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
  }, []);

  const flush = useCallback(async () => {
    const items = readQueue();
    if (!items.length) return;
    let sent = 0;
    const rest = [];
    for (const it of items) {
      try {
        await api.completeLesson(it.id, it.score).then((r) => {
          if (r.queued) throw new ApiError(0, "offline");
        });
        sent++;
      } catch (e) {
        // 4xx (e.g. lesson locked) can never succeed: drop it. Network errors stay queued.
        if (!(e instanceof ApiError && e.status >= 400 && e.status < 500)) rest.push(it);
      }
    }
    // completeLesson re-queues on network failure; rewrite with exactly what is left
    writeQueue(rest);
    if (sent > 0) {
      toast.success(t("offline.synced"));
      qc.invalidateQueries({ queryKey: queryKeys.me });
      qc.invalidateQueries({ queryKey: queryKeys.lessons });
      qc.invalidateQueries({ queryKey: queryKeys.progress });
    }
  }, [qc, t]);

  useEffect(() => {
    if (online) flush();
  }, [online, flush]);

  if (online) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex justify-center pt-[calc(env(safe-area-inset-top)+0.5rem)]" role="status">
      <span className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-[12.5px] font-semibold text-ink-foreground shadow-lift">
        <CloudOff className="h-3.5 w-3.5" /> {queued > 0 ? t("offline.bannerQueued", { n: queued }) : t("offline.banner")}
      </span>
    </div>
  );
}
