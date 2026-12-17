import { enqueueComplete } from "./offline-queue";
import type {
  AdminLessonInput,
  AdminMetrics,
  AdminUsage,
  AdminUser,
  AuthResponse,
  ClassDetail,
  ClassSummary,
  ClassStats,
  FriendsData,
  FriendBoard,
  League,
  PlansData,
  Quota,
  ReferralInfo,
  CompleteResult,
  LessonDetail,
  LessonSummary,
  Progress,
  PronunciationResult,
  TestQuestion,
  TestResult,
  TutorReply,
  TutorSession,
  User,
  WeeklyReport,
} from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "1";

const TOKEN_KEY = "speakqaz.token";

export class ApiError extends Error {
  status: number;
  /** machine code from the API error body (e.g. QUOTA) */
  code?: string;
  /** the whole parsed error body (extra fields like resetAt/limit/plan, or a message list) */
  data?: Record<string, unknown>;
  constructor(status: number, message: string, data?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.code = typeof data?.code === "string" ? data.code : undefined;
  }
  /** all validation messages (the API returns a list on 400) */
  get messages(): string[] {
    const m = this.data?.message;
    return Array.isArray(m) ? m.map(String) : [this.message];
  }
}

/** Ask the service worker (if any) to drop cached per-user API responses. */
function clearApiCache() {
  try {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) navigator.serviceWorker.controller?.postMessage({ type: "clear-api" });
  } catch {
    /* ignore */
  }
}

export const tokenStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    clearApiCache();
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* ignore */
    }
  },
  clear() {
    clearApiCache();
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

function extractMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const m = (data as { message?: unknown }).message;
    if (typeof m === "string") return m;
    if (Array.isArray(m) && m.length) return String(m[0]);
  }
  return fallback;
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  if (USE_MOCKS) {
    const { mockRequest } = await import("./mocks");
    return mockRequest<T>(method, path, body);
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Network error");
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const isAuthCall = path === "/auth/login" || path === "/auth/register";
    if (res.status === 401 && !isAuthCall && typeof window !== "undefined") {
      tokenStore.clear();
      // Full navigation on purpose: resets all client state after the session expired.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (!window.location.pathname.startsWith("/auth")) window.location.href = "/auth";
    }
    throw new ApiError(
      res.status,
      extractMessage(data, res.statusText || "Request failed"),
      data && typeof data === "object" ? (data as Record<string, unknown>) : undefined,
    );
  }
  return data as T;
}

export const api = {
  register: (body: { name: string; email: string; password: string; referralCode?: string }) =>
    request<AuthResponse>("POST", "/auth/register", body),
  login: (body: { email: string; password: string }) => request<AuthResponse>("POST", "/auth/login", body),
  me: () => request<User>("GET", "/me"),
  updateName: (name: string) => request<User>("PATCH", "/me", { name }),
  lessons: () => request<LessonSummary[]>("GET", "/lessons"),
  lesson: (id: string | number) => request<LessonDetail>("GET", `/lessons/${id}`),
  /** Offline-tolerant: on a network failure the result is queued and flushed when back online. */
  completeLesson: async (id: string | number, score: number): Promise<CompleteResult> => {
    try {
      return await request<CompleteResult>("POST", `/lessons/${id}/complete`, { score });
    } catch (e) {
      if (e instanceof ApiError && e.status === 0 && typeof window !== "undefined") {
        enqueueComplete(id, score);
        return { xpGained: 0, xp: 0, streak: 0, queued: true };
      }
      throw e;
    }
  },
  progress: () => request<Progress>("GET", "/progress"),
  testQuestions: () => request<TestQuestion[]>("GET", "/test/questions"),
  submitTest: (answers: { questionId: string | number; answer: string }[]) =>
    request<TestResult>("POST", "/test/submit", { answers }),
  startTutor: (topic: string) => request<TutorSession>("POST", "/tutor/sessions", { topic }),
  sendTutorMessage: (sessionId: string | number, text: string, opts: { source?: "voice" | "keyboard"; alternatives?: string[]; lang?: "en" | "kk" } = {}) =>
    request<TutorReply>("POST", `/tutor/sessions/${sessionId}/messages`, { text, ...opts }),
  pronunciation: (target: string, transcript: string) =>
    request<PronunciationResult>("POST", "/tutor/pronunciation", { target, transcript }),
  weeklyReport: () => request<WeeklyReport>("GET", "/reports/weekly"),
  quota: () => request<Quota>("GET", "/me/quota"),
  setGoal: (weeklyGoalMin: number) => request<{ weeklyGoalMin: number }>("PUT", "/me/goal", { weeklyGoalMin }),
  saveLessonProgress: (id: string | number, body: { stepIndex: number; answers?: unknown }) =>
    request<unknown>("PUT", `/lessons/${id}/progress`, body),
  plans: () => request<PlansData>("GET", "/plans"),
  checkout: () => request<{ status: string; url?: string }>("POST", "/plans/checkout", { plan: "pro" }),
  league: () => request<League>("GET", "/leagues/current"),
  friends: () => request<FriendsData>("GET", "/friends"),
  friendBoard: () => request<FriendBoard>("GET", "/leaderboard/friends"),
  friendRequest: (body: { email?: string; code?: string }) => request<unknown>("POST", "/friends/request", body),
  friendAccept: (id: string | number) => request<unknown>("POST", `/friends/${id}/accept`),
  friendRemove: (id: string | number) => request<unknown>("DELETE", `/friends/${id}`),
  referral: () => request<ReferralInfo>("GET", "/referrals/me"),
  redeem: (code: string) => request<{ ok?: boolean; proDays?: number }>("POST", "/referrals/redeem", { code }),
  classes: () => request<ClassSummary[]>("GET", "/classes"),
  createClass: (name: string) => request<ClassSummary>("POST", "/classes", { name }),
  joinClass: (code: string) => request<unknown>("POST", "/classes/join", { code }),
  classDetail: (id: string) => request<ClassDetail>("GET", `/classes/${id}`),
  classStats: (id: string) => request<ClassStats>("GET", `/classes/${id}/summary`),
  adminMetrics: (days: number) => request<AdminMetrics>("GET", `/admin/metrics?days=${days}`),
  adminUsage: (days: number) => request<AdminUsage>("GET", `/admin/usage?days=${days}`),
  adminUsers: (q: string) => request<AdminUser[]>("GET", `/admin/users?q=${encodeURIComponent(q)}`),
  adminGrantPro: (id: string, days: number) => request<unknown>("POST", `/admin/users/${id}/grant-pro`, { days }),
  adminCreateLesson: (body: AdminLessonInput) => request<unknown>("POST", "/admin/lessons", body),
  adminUpdateLesson: (id: string, body: Partial<AdminLessonInput>) => request<unknown>("PUT", `/admin/lessons/${id}`, body),
  adminDeleteLesson: (id: string) => request<unknown>("DELETE", `/admin/lessons/${id}`),
};
