// Types for the SpeakQaz API contract (see README for deviations / tolerated variations).

export type Level = "A1" | "A2" | "B1" | "B2";

export interface User {
  id: string | number;
  name: string;
  email: string;
  grade?: number | null;
  level: Level | string;
  xp: number;
  streak: number;
  lastActiveAt?: string | null;
  role?: "student" | "teacher" | "admin";
  plan?: "free" | "pro";
  proUntil?: string | null;
  weeklyGoalMin?: number;
  referralCode?: string;
}

export interface AuthResponse {
  token: string;
  user: Partial<User> & { id: string | number; name: string; email: string };
  referral?: { ok: boolean; proDays?: number; error?: string };
}

export interface LessonSummary {
  id: string | number;
  title: string;
  titleKk: string;
  topic: string;
  level: Level | string;
  order: number;
  durationMin: number;
  locked: boolean;
  completed: boolean;
}

export interface VocabItem {
  en: string;
  kk: string;
  example?: string;
  /** optional extras (not in the contract; rendered when present) */
  ru?: string;
  emoji?: string;
  ipa?: string;
}

export type MatchPair = { left?: string; right?: string; en?: string; kk?: string } | [string, string];

export interface Exercise {
  id: string | number;
  type: "choice" | "fill" | "match";
  prompt: string;
  promptKk?: string;
  options?: string[];
  pairs?: MatchPair[];
  /** choice/fill: the correct option text (or its index); match: unused */
  answer?: string | number | string[];
  explanationKk?: string;
}

export interface LessonDetail {
  id: string | number;
  title: string;
  titleKk: string;
  topic: string;
  level: Level | string;
  durationMin?: number;
  videoUrl?: string;
  vocabulary: VocabItem[];
  exercises: Exercise[];
  resume?: { stepIndex: number; answers?: unknown; updatedAt?: string } | null;
}

export interface CompleteResult {
  xpGained: number;
  xp: number;
  streak: number;
  levelUp?: boolean | string | null;
  /** true when the completion was stored offline and will be sent later */
  queued?: boolean;
}

export interface WeeklyDay {
  day: string;
  minutes: number;
  xp: number;
}

export interface Progress {
  level: Level | string;
  xp: number;
  streak: number;
  lessonsCompleted: number;
  lessonsTotal: number;
  weekly: WeeklyDay[];
  recentTopics?: string[];
}

export interface TestQuestion {
  id: string | number;
  prompt: string;
  options: string[];
}

export interface TestResult {
  level: Level | string;
  score: number;
  recommendedLessonId?: string | number | null;
}

export interface TutorSession {
  id: string | number;
  greeting: string;
}

export interface Correction {
  original: string;
  corrected: string;
  explanationKk: string;
  /** grammar | word | name | kazakh_input | unclear (LLM tutor only) */
  type?: string;
  translationKz?: string;
  readingKz?: string;
}

export interface TutorReply {
  reply: string;
  correction: Correction | null;
  pronunciationTips?: string[] | string | null;
  /** Kazakh translation of `reply` */
  replyKk?: string;
  /** How to say the learner's Kazakh sentence in English */
  hintEn?: string;
  praiseKz?: string;
  askRepeat?: boolean;
  mode?: "dialog" | "help";
  intent?: "question_to_aidos" | "answer_in_kazakh" | "translate_request";
  /** Aidos's Kazakh answer to a question (intent question_to_aidos) */
  answerKz?: string;
  quickReplies?: string[];
  source?: "rule" | "cache" | "llm";
}

export interface PronunciationResult {
  score: number;
  wordFeedback: { word: string; ok: boolean; hintKk?: string }[];
}

export interface WeeklyReport {
  minutesSpoken: number;
  sessions: number;
  topics: string[];
  mistakesTop: (string | { text?: string; mistake?: string; count?: number })[];
  xp: number;
  streak: number;
  summaryKk: string;
}

export interface Quota {
  used: number;
  limit: number;
  resetAt: string;
  plan: "free" | "pro";
}

export interface PlansData {
  plans: { id: string; tutorMsgsPerDay: number; priceKzt?: number | null }[];
  paymentProvider?: string;
}

export interface LeagueRow {
  rank: number;
  userId: string;
  name: string;
  streak: number;
  weeklyXp: number;
  me: boolean;
  zone: "promote" | "demote" | "stay" | string;
}
export interface League {
  tier: number;
  tierName: string;
  weekStart: string;
  endsAt: string;
  size: number;
  promoteCount: number;
  demoteCount: number;
  standings: LeagueRow[];
}

export interface Friend {
  friendshipId: string;
  id: string;
  name: string;
  level: string;
  streak: number;
  weeklyXp: number;
}
export interface FriendsData {
  friends: Friend[];
  incoming: { id: string; name: string; friendshipId?: string }[];
  outgoing: { id: string; name: string; friendshipId?: string }[];
}
export interface FriendBoard {
  weekStart: string;
  standings: { rank: number; id: string; name: string; level: string; streak: number; weeklyXp: number; me: boolean }[];
}

export interface ReferralInfo {
  code: string;
  proDaysPerReferral?: number;
  invited: number;
  proDaysEarned: number;
  redeemed: boolean;
  referrals: { name: string; joinedAt: string }[];
}

export interface ClassSummary {
  id: string;
  name: string;
  joinCode?: string;
  studentCount?: number;
  teacher?: string;
  createdAt?: string;
  joinedAt?: string;
}
export interface RosterStudent {
  id: string;
  name: string;
  level: string;
  streak: number;
  weeklyMinutes: number;
  weeklyXp?: number;
  lessonsDone: number;
  lastActiveAt: string | null;
  topMistakes: { pattern: string; count: number }[];
}
export interface ClassDetail {
  id: string;
  name: string;
  joinCode: string;
  students: RosterStudent[];
}
export interface ClassStats {
  id: string;
  name: string;
  studentCount: number;
  activeThisWeek: number;
  avgWeeklyMinutes: number;
  avgStreak: number;
  totalLessonsDone: number;
  levels: Record<string, number>;
  topMistakes: { pattern: string; count: number }[];
  inactive: { id: string; name: string; lastActiveAt: string | null }[];
}

export interface AdminMetrics {
  rangeDays: number;
  signups: { total: number; inRange: number; perDay: { date: string; count: number }[] };
  activeUsers: { dau: number; wau: number; activeInRange: number };
  retention: { d1: number | null; d7: number | null };
  funnel: { lessonStartUsers: number; lessonCompleteUsers: number; startToCompleteRate: number; lessonsCompletedInRange: number };
  tutor?: { usersWithTutor: number; totalMinutes: number };
  plans: { free: number; pro: number; proPermanent?: number };
  roles?: Record<string, number>;
}
export interface AdminUsage {
  provider: string;
  model: string;
  dailyBudgetUsd: number;
  spentTodayUsd: number;
  totals: { calls: number; llmCalls: number; cacheHits: number; ruleHits: number; inputTokens: number; outputTokens: number; costUsd: number; cacheHitRate: number; ruleHitRate: number; llmRate: number };
  days: { date: string; calls: number; llmCalls: number; cacheHits: number; ruleHits: number; inputTokens: number; outputTokens: number; costUsd: number }[];
}
export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  plan: string;
  proUntil: string | null;
  level: string;
  createdAt: string;
}
export interface AdminLessonInput {
  id?: string;
  title: string;
  titleKk: string;
  topic: string;
  level: string;
  order?: number;
  durationMin: number;
  videoUrl?: string | null;
  vocabulary: unknown;
  exercises: unknown;
}
