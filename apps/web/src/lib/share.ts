import { toast } from "sonner";
import { track } from "./track";

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Native share sheet when available, clipboard otherwise. `copiedMsg` is the toast shown on fallback. */
export async function shareOrCopy(opts: { text: string; url?: string; kind: string; copiedMsg: string }): Promise<void> {
  const full = opts.url ? `${opts.text}\n${opts.url}` : opts.text;
  track("share", { kind: opts.kind });
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ text: opts.text, url: opts.url });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
  }
  if (await copyText(full)) toast.success(opts.copiedMsg);
}

export function inviteUrl(code: string): string {
  return `${typeof window === "undefined" ? "" : window.location.origin}/auth?ref=${encodeURIComponent(code)}`;
}
