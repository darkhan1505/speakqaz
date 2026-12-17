import { API_URL, USE_MOCKS, tokenStore } from "./api";

export type EventName =
  | "signup" | "login" | "lesson_start" | "lesson_complete" | "placement_complete" | "tutor_message"
  | "pronunciation" | "quota_hit" | "referral_redeem" | "friend_request" | "friend_accept" | "class_join"
  | "goal_set" | "page_view" | "paywall_view" | "upgrade_click" | "share" | "install_prompt";

/** Fire-and-forget analytics. Never throws, never awaited by UI code. */
export function track(name: EventName, props: Record<string, unknown> = {}): void {
  if (typeof window === "undefined" || USE_MOCKS) return;
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const token = tokenStore.get();
    if (token) headers.Authorization = `Bearer ${token}`;
    void fetch(`${API_URL}/events`, { method: "POST", headers, body: JSON.stringify({ name, props }), keepalive: true }).catch(() => {});
  } catch {
    /* ignore */
  }
}
