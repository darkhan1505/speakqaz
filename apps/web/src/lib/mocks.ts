/* In-client fixtures that mimic the SpeakQaz API. Enabled with NEXT_PUBLIC_USE_MOCKS=1.
   Lesson/test content comes from the original prototype. */
import { ApiError } from "./api";
import type {
  AuthResponse, CompleteResult, LessonDetail, LessonSummary, Level, Progress, PronunciationResult,
  TestQuestion, TestResult, TutorReply, TutorSession, User, WeeklyReport,
} from "./types";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

/* ---------- lessons ---------- */
const lessonMeta: [number, string, string, string, number][] = [
  [1, "Greetings", "Сәлемдесу", "greetings", 8],
  [2, "My family", "Менің отбасым", "family", 9],
  [3, "Colours", "Түстер", "colours", 7],
  [4, "School bag", "Мектеп қобдишасы", "school", 10],
  [5, "Animals", "Жануарлар", "animals", 9],
  [6, "Counting", "Санақ", "numbers", 8],
  [7, "Food", "Тағам", "food", 9],
  [8, "Toys", "Ойыншықтар", "toys", 8],
  [9, "My day", "Күн тәртібі", "daily", 10],
  [10, "Weather", "Ауа райы", "weather", 8],
  [11, "Friends", "Достар", "friends", 9],
  [12, "Review", "Қайталау", "review", 12],
];

type V = { en: string; kk: string; ru: string; emoji: string; ipa: string };
const v = (en: string, kk: string, ru: string, emoji: string, ipa: string): V => ({ en, kk, ru, emoji, ipa });

const details: Record<number, LessonDetail> = {
  1: {
    id: 1, title: "Greetings", titleKk: "Сәлемдесу", topic: "greetings", level: "A1", durationMin: 8,
    vocabulary: [
      v("Hello", "Сәлем", "Привет", "👋", "/həˈləʊ/"), v("My name is", "Менің атым —", "Меня зовут —", "🙋", "/maɪ neɪm ɪz/"),
      v("Good morning", "Қайырлы таң", "Доброе утро", "🌅", "/ɡʊd ˈmɔːnɪŋ/"), v("Goodbye", "Сау бол", "Пока", "👋", "/ɡʊdˈbaɪ/"),
      v("Thank you", "Рақмет", "Спасибо", "🙏", "/ˈθæŋk juː/"), v("Nice to meet you", "Танысқаныма қуаныштымын", "Приятно познакомиться", "🤝", "/naɪs tə miːt juː/"),
    ],
    exercises: [
      { id: "1-1", type: "choice", prompt: "How do you say «Сәлем» in English?", promptKk: "«Сәлем» дегенді ағылшынша қалай айтады?", options: ["Hello", "Goodbye", "Thank you"], answer: "Hello", explanationKk: "«Hello» — кез келген адаммен амандасқанда қолданылады." },
      { id: "1-2", type: "fill", prompt: "___ name is Aruzhan.", promptKk: "Бос орынға дұрыс сөзді қой", options: ["My", "I", "Me"], answer: "My", explanationKk: "«My» — менің дегенді білдіретін тәуелдік сөз." },
      { id: "1-3", type: "match", prompt: "Match the words", promptKk: "Сөздерді аудармасымен сәйкестендір", pairs: [{ left: "Hello", right: "Сәлем" }, { left: "Goodbye", right: "Сау бол" }, { left: "Thank you", right: "Рақмет" }, { left: "Good morning", right: "Қайырлы таң" }] },
      { id: "1-4", type: "choice", prompt: "What do you say to a friend when you leave?", promptKk: "Досыңмен қоштасқанда не дейсің?", options: ["Good morning", "Goodbye", "My name is"], answer: "Goodbye", explanationKk: "«Goodbye» — қоштасу кезінде айтылады." },
    ],
  },
  2: {
    id: 2, title: "My family", titleKk: "Менің отбасым", topic: "family", level: "A1", durationMin: 9,
    vocabulary: [
      v("Mother", "Ана", "Мама", "👩", "/ˈmʌðə/"), v("Father", "Әке", "Папа", "👨", "/ˈfɑːðə/"), v("Sister", "Әпке / қарындас", "Сестра", "👧", "/ˈsɪstə/"),
      v("Brother", "Аға / іні", "Брат", "👦", "/ˈbrʌðə/"), v("Grandmother", "Әже", "Бабушка", "👵", "/ˈɡrænmʌðə/"), v("Family", "Отбасы", "Семья", "👨‍👩‍👧", "/ˈfæməli/"),
    ],
    exercises: [
      { id: "2-1", type: "choice", prompt: "How do you say «Әже» in English?", promptKk: "«Әже» дегенді ағылшынша қалай айтады?", options: ["Grandmother", "Mother", "Sister"], answer: "Grandmother", explanationKk: "«Grandmother» — әже. «Grand» қосымшасы үлкен буынды білдіреді." },
      { id: "2-2", type: "fill", prompt: "This is my ___. She is my mother.", promptKk: "Бос орынға дұрыс сөзді қой", options: ["family", "father", "brother"], answer: "family", explanationKk: "Сөйлемде отбасы туралы айтылып тұр, сондықтан «family» сәйкес келеді." },
      { id: "2-3", type: "match", prompt: "Match the family members", promptKk: "Отбасы мүшелерін сәйкестендір", pairs: [{ left: "Father", right: "Әке" }, { left: "Sister", right: "Әпке" }, { left: "Brother", right: "Аға" }, { left: "Mother", right: "Ана" }] },
      { id: "2-4", type: "choice", prompt: "How do you say «Менің отбасым үлкен»?", promptKk: "«Менің отбасым үлкен» қалай айтылады?", options: ["My family is big.", "My family big.", "I family is big."], answer: "My family is big.", explanationKk: "Ағылшынша сөйлемде «is» етістігі міндетті түрде керек." },
    ],
  },
  3: {
    id: 3, title: "Colours", titleKk: "Түстер", topic: "colours", level: "A1", durationMin: 7,
    vocabulary: [
      v("Red", "Қызыл", "Красный", "🔴", "/red/"), v("Blue", "Көк", "Синий", "🔵", "/bluː/"), v("Green", "Жасыл", "Зелёный", "🟢", "/ɡriːn/"),
      v("Yellow", "Сары", "Жёлтый", "🟡", "/ˈjeləʊ/"), v("White", "Ақ", "Белый", "⚪", "/waɪt/"), v("Black", "Қара", "Чёрный", "⚫", "/blæk/"),
    ],
    exercises: [
      { id: "3-1", type: "choice", prompt: "What colour is a banana?", promptKk: "Банан қандай түсті?", options: ["Yellow", "Blue", "Black"], answer: "Yellow", explanationKk: "Банан сары — banana is yellow." },
      { id: "3-2", type: "fill", prompt: "The apple is ___.", promptKk: "Алма қызыл. Бос орынды толтыр", options: ["red", "green", "white"], answer: "red", explanationKk: "Қызыл — red." },
      { id: "3-3", type: "match", prompt: "Match the colours", promptKk: "Түстерді сәйкестендір", pairs: [{ left: "Green", right: "Жасыл" }, { left: "White", right: "Ақ" }, { left: "Black", right: "Қара" }, { left: "Blue", right: "Көк" }] },
    ],
  },
  4: {
    id: 4, title: "School bag", titleKk: "Мектеп қобдишасы", topic: "school", level: "A1", durationMin: 10,
    vocabulary: [
      v("Book", "Кітап", "Книга", "📕", "/bʊk/"), v("Pen", "Қалам", "Ручка", "🖊️", "/pen/"), v("Pencil", "Қарындаш", "Карандаш", "✏️", "/ˈpensl/"),
      v("Bag", "Сөмке", "Рюкзак", "🎒", "/bæɡ/"), v("Notebook", "Дәптер", "Тетрадь", "📓", "/ˈnəʊtbʊk/"), v("Ruler", "Сызғыш", "Линейка", "📏", "/ˈruːlə/"),
    ],
    exercises: [
      { id: "4-1", type: "choice", prompt: "How do you say «Дәптер» in English?", promptKk: "«Дәптер» дегенді ағылшынша қалай айтады?", options: ["Notebook", "Book", "Bag"], answer: "Notebook", explanationKk: "«Notebook» — дәптер, ал «book» — кітап." },
      { id: "4-2", type: "fill", prompt: "I have a ___ in my bag.", promptKk: "Сөмкеде қарындаш бар", options: ["pencil", "book", "ruler"], answer: "pencil", explanationKk: "«Pencil» — қарындаш." },
      { id: "4-3", type: "match", prompt: "Match the school things", promptKk: "Мектеп заттарын сәйкестендір", pairs: [{ left: "Book", right: "Кітап" }, { left: "Pen", right: "Қалам" }, { left: "Bag", right: "Сөмке" }, { left: "Ruler", right: "Сызғыш" }] },
      { id: "4-4", type: "choice", prompt: "What do you say when the teacher comes in?", promptKk: "Мұғалім кіргенде не дейсің?", options: ["Good morning, teacher!", "Goodbye, teacher!", "My name is teacher."], answer: "Good morning, teacher!", explanationKk: "Сабақ басында «Good morning» деп амандасады." },
    ],
  },
};

/* ---------- placement test (correct answer sits at varying positions) ---------- */
const testBank: { prompt: string; options: string[]; correct: string }[] = [
  { prompt: "What is your name?", options: ["I like apples.", "I am nine years old.", "My name is Aruzhan."], correct: "My name is Aruzhan." },
  { prompt: "I ___ a student.", options: ["am", "is", "are"], correct: "am" },
  { prompt: "Which word is a colour?", options: ["table", "red", "run"], correct: "red" },
  { prompt: "The plural of «box» is …", options: ["boxs", "boxies", "boxes"], correct: "boxes" },
  { prompt: "She ___ to school every day.", options: ["go", "goes", "going"], correct: "goes" },
  { prompt: "Which word is a family word?", options: ["window", "yellow", "sister"], correct: "sister" },
  { prompt: "I have two ___.", options: ["cat", "cats", "cates"], correct: "cats" },
  { prompt: "___ you like milk?", options: ["Does", "Do", "Are"], correct: "Do" },
  { prompt: "Yesterday I ___ to the park.", options: ["go", "going", "went"], correct: "went" },
  { prompt: "Choose the correct question.", options: ["Where you live?", "Where do you live?", "Where does you live?"], correct: "Where do you live?" },
  { prompt: "He is taller ___ his brother.", options: ["then", "that", "than"], correct: "than" },
  { prompt: "If it ___ tomorrow, we will stay at home.", options: ["rains", "rain", "will rain"], correct: "rains" },
  { prompt: "I have lived here ___ 2019.", options: ["for", "since", "from"], correct: "since" },
  { prompt: "The film was so ___ that I fell asleep.", options: ["bored", "bore", "boring"], correct: "boring" },
  { prompt: "By the time we arrived, the lesson ___.", options: ["has started", "starts", "had started"], correct: "had started" },
];

/* ---------- state ---------- */
interface MockState {
  user: User;
  completed: number[];
  minutesToday: number;
  sessions: number;
  topics: string[];
  mistakes: Record<string, number>;
  spoken: number;
}
const STATE_KEY = "speakqaz.mock";

function initialState(): MockState {
  return {
    user: { id: 1, name: "Аружан", email: "demo@speakqaz.kz", grade: 3, level: "A1", xp: 1240, streak: 12, lastActiveAt: new Date().toISOString() },
    completed: [1, 2, 3], minutesToday: 6, sessions: 4, topics: ["intro", "family"], mistakes: { "Артикль «is» тастап кету": 3, "years old": 2 }, spoken: 42,
  };
}
let state: MockState | null = null;
function getState(): MockState {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    state = raw ? (JSON.parse(raw) as MockState) : initialState();
  } catch {
    state = initialState();
  }
  return state;
}
function save() {
  try {
    window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function lessonList(): LessonSummary[] {
  const s = getState();
  return lessonMeta.map(([id, title, titleKk, topic, durationMin], i) => {
    const completed = s.completed.includes(id);
    const prevDone = i === 0 || s.completed.includes(lessonMeta[i - 1][0]);
    return { id, title, titleKk, topic, level: "A1", order: i + 1, durationMin, locked: !completed && !prevDone, completed };
  });
}

function weekly() {
  const s = getState();
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const mins = [12, 8, 15, 0, 10, 6, s.minutesToday];
  return days.map((day, i) => ({ day, minutes: mins[i], xp: mins[i] * 5 }));
}

/* ---------- tutor ---------- */
const greetings: Record<string, string> = {
  intro: "Hi! I'm Aidos. What's your name?",
  family: "Let's talk about your family. How many people are in your family?",
  school: "Hi! How was your school day today?",
  cafe: "Welcome to the cafe! What would you like to order?",
  travel: "Let's plan a trip. Where would you like to go?",
};
const followUps: Record<string, string[]> = {
  intro: ["Nice to meet you! How old are you?", "That's a great age. What do you like to do after school?", "Me too! Do you play with your friends?"],
  family: ["Lovely. Do you have a brother or a sister?", "Is she older or younger than you?", "So she is your big sister. Do you help her at home?"],
  school: ["Nice! What is your favourite subject?", "Two favourites, that's fine. What do you draw?", "Cats are great models. What is your cat's name?"],
  cafe: ["Of course! Chocolate or vanilla?", "It is five hundred tenge. Anything to drink?", "Perfect. Here you are. Enjoy your ice cream!"],
  travel: ["Almaty is beautiful! What will you do there?", "Apples from Almaty are famous. Will you go by train or by plane?", "Trains are fun. Don't forget your ticket!"],
};
const tutorSessions = new Map<string, { topic: string; turns: number }>();

const rules: { re: RegExp; fix: (m: RegExpMatchArray, text: string) => string; why: string }[] = [
  { re: /\bmy name (?!is\b)(\w+)/i, fix: (m, t) => t.replace(m[0], `My name is ${m[1]}`), why: "Ағылшынша «is» етістігін тастап кетуге болмайды: My name is ..." },
  { re: /\bI am (\w+) years?(?! old)/i, fix: (m, t) => t.replace(m[0], `I am ${m[1]} years old`), why: "Жасты айтқанда «years old» тіркесі қолданылады." },
  { re: /\bI like (play|go|read|draw|swim)\b/i, fix: (m, t) => t.replace(m[0], `I like ${m[1]}ing`), why: "«like»-тан кейін етістікке -ing жалғанады: I like playing." },
  { re: /\bI want (go|play|eat|visit)\b/i, fix: (m, t) => t.replace(m[0], `I want to ${m[1]}`), why: "«want»-тан кейін «to» шылауы қойылады: want to go." },
  { re: /\b(she|he) name\b/i, fix: (m, t) => t.replace(m[0], `${m[1].toLowerCase() === "she" ? "Her" : "His"} name`), why: "Тәуелдік есімдік қолданылады: her / his name." },
];

/* ---------- router ---------- */
export async function mockRequest<T>(method: Method, path: string, body?: unknown): Promise<T> {
  await delay();
  const b = (body ?? {}) as Record<string, unknown>;
  const s = getState();
  const authed = !!window.localStorage.getItem("speakqaz.token");
  const needAuth = () => {
    if (!authed) throw new ApiError(401, "Unauthorized");
  };
  const ok = (x: unknown) => x as T;

  if (method === "POST" && path === "/auth/login") {
    if (!b.email || !b.password) throw new ApiError(400, "Email / password required");
    if (String(b.password).length < 8) throw new ApiError(401, "Invalid credentials");
    const res: AuthResponse = { token: "mock-token", user: s.user };
    return ok(res);
  }
  if (method === "POST" && path === "/auth/register") {
    state = { ...initialState(), completed: [], minutesToday: 0, sessions: 0, topics: [], mistakes: {}, spoken: 0 };
    state.user = { ...state.user, name: String(b.name || "Оқушы"), email: String(b.email), grade: (b.grade as number) ?? null, xp: 0, streak: 0 };
    save();
    const res: AuthResponse = { token: "mock-token", user: state.user };
    return ok(res);
  }
  needAuth();

  if (method === "GET" && path === "/me") return ok(s.user);
  if (method === "GET" && path === "/lessons") return ok(lessonList());

  let m = path.match(/^\/lessons\/(\d+)$/);
  if (method === "GET" && m) {
    const id = Number(m[1]);
    const item = lessonList().find((l) => l.id === id);
    if (!item) throw new ApiError(404, "Lesson not found");
    if (item.locked) throw new ApiError(403, "Lesson locked");
    const d = details[id];
    if (!d) throw new ApiError(404, "Lesson not found");
    return ok(d);
  }
  m = path.match(/^\/lessons\/(\d+)\/complete$/);
  if (method === "POST" && m) {
    const id = Number(m[1]);
    const score = Number(b.score ?? 0);
    const first = !s.completed.includes(id);
    const xpGained = Math.round(20 + score / 5) + (first ? 10 : 0);
    if (first) s.completed.push(id);
    s.user.xp += xpGained;
    s.user.streak = Math.max(s.user.streak, 1);
    s.minutesToday += lessonMeta.find((l) => l[0] === id)?.[4] ?? 8;
    save();
    const res: CompleteResult = { xpGained, xp: s.user.xp, streak: s.user.streak, levelUp: false };
    return ok(res);
  }
  if (method === "GET" && path === "/progress") {
    const res: Progress = {
      level: s.user.level, xp: s.user.xp, streak: s.user.streak, lessonsCompleted: s.completed.length, lessonsTotal: lessonMeta.length,
      weekly: weekly(), recentTopics: s.topics,
    };
    return ok(res);
  }
  if (method === "GET" && path === "/test/questions") {
    const res: TestQuestion[] = testBank.map((q, i) => ({ id: i + 1, prompt: q.prompt, options: q.options }));
    return ok(res);
  }
  if (method === "POST" && path === "/test/submit") {
    const answers = (b.answers as { questionId: number; answer: string }[]) ?? [];
    const correct = answers.filter((a) => testBank[Number(a.questionId) - 1]?.correct === a.answer).length;
    const level: Level = correct <= 4 ? "A1" : correct <= 8 ? "A2" : correct <= 12 ? "B1" : "B2";
    s.user.level = level;
    save();
    const res: TestResult = { level, score: correct, recommendedLessonId: level === "A1" ? 1 : level === "A2" ? 2 : 4 };
    return ok(res);
  }
  if (method === "POST" && path === "/tutor/sessions") {
    const topic = String(b.topic || "intro");
    const id = `mock-${Date.now()}`;
    tutorSessions.set(id, { topic, turns: 0 });
    s.sessions += 1;
    if (!s.topics.includes(topic)) s.topics.push(topic);
    save();
    const res: TutorSession = { id, greeting: greetings[topic] ?? greetings.intro };
    return ok(res);
  }
  m = path.match(/^\/tutor\/sessions\/([^/]+)\/messages$/);
  if (method === "POST" && m) {
    const sess = tutorSessions.get(m[1]);
    if (!sess) throw new ApiError(404, "Session not found");
    const text = String(b.text || "");
    let correction: TutorReply["correction"] = null;
    for (const r of rules) {
      const mm = text.match(r.re);
      if (mm) {
        const corrected = r.fix(mm, text);
        correction = { original: text, corrected, explanationKk: r.why };
        s.mistakes[r.why] = (s.mistakes[r.why] ?? 0) + 1;
        break;
      }
    }
    const list = followUps[sess.topic] ?? followUps.intro;
    const reply = list[sess.turns % list.length];
    sess.turns += 1;
    s.spoken += 1;
    s.minutesToday += 1;
    save();
    const res: TutorReply = { reply, correction, pronunciationTips: sess.turns === 1 ? ["Айтылуы: water — /ˈwɔːtə/"] : null };
    return ok(res);
  }
  if (method === "POST" && path === "/tutor/pronunciation") {
    const target = String(b.target || "");
    const transcript = String(b.transcript || "").toLowerCase().replace(/[^a-z' ]/g, "");
    const heard = new Set(transcript.split(/\s+/));
    const words = target.split(/\s+/).filter(Boolean);
    const wordFeedback = words.map((w) => {
      const ok2 = heard.has(w.toLowerCase().replace(/[^a-z']/g, ""));
      return { word: w, ok: ok2, hintKk: ok2 ? undefined : `«${w}» сөзін анығырақ айтып көр.` };
    });
    const score = words.length ? Math.round((wordFeedback.filter((x) => x.ok).length / words.length) * 100) : 0;
    const res: PronunciationResult = { score, wordFeedback };
    return ok(res);
  }
  if (method === "GET" && path === "/reports/weekly") {
    const res: WeeklyReport = {
      minutesSpoken: weekly().reduce((a, d) => a + d.minutes, 0), sessions: s.sessions, topics: s.topics,
      mistakesTop: Object.entries(s.mistakes).sort((a, z) => z[1] - a[1]).slice(0, 3).map(([text, count]) => ({ text, count })),
      xp: weekly().reduce((a, d) => a + d.xp, 0), streak: s.user.streak,
      summaryKk: `${s.user.name} осы аптада ${s.sessions} рет AI тәлімгермен сөйлесті. Ең жиі қате — етістіктің қолданылуы, бірақ әр әңгімеде нәтиже жақсарып келеді.`,
    };
    return ok(res);
  }
  throw new ApiError(404, `Mock: ${method} ${path} not implemented`);
}
