/** Small per-device preferences (daily goal, reminder toggle). Safe against blocked storage. */
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export const storage = {
  getGoal(): number {
    if (typeof window === "undefined") return 10;
    const n = Number(read("speakqaz.goal"));
    return n >= 5 && n <= 30 ? n : 10;
  },
  setGoal(n: number) {
    write("speakqaz.goal", String(n));
  },
  getReminder(): boolean {
    if (typeof window === "undefined") return true;
    return read("speakqaz.reminder") !== "0";
  },
  setReminder(on: boolean) {
    write("speakqaz.reminder", on ? "1" : "0");
  },
};
