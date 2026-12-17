/**
 * Aidos, the product character. Source of truth for his profile, palette and lines.
 * Full rules: docs/aidos.md. Do not change the look or colors without the owner's request.
 */

export type AidosMood = "hi" | "happy" | "think" | "proud";

export const AIDOS = {
  name: "Айдос",
  age: "8-10",
  city: "Көкшетау",
  mother: "Сауле",
  friends: ["Том (турист, Лондон)", "Эмма (гид)", "Болат (сатушы)"],
} as const;

/** Exact palette of the approved drawing (public/aidos-final.svg). Keep in sync with docs/aidos.md. */
export const AIDOS_COLORS = {
  outline: "#3A2618", // outline, stroke width 3
  skin: "#F5C9A0",
  hair: "#2E211B",
  tubeteika: "#8A5530",
  tubeteikaRim: "#74441F", // smooth, no ornament
  gold: "#F5B014", // ornament, bead, shoe stripe, shirt stitching
  cream: "#FFF1D6", // ornament outline, center seam, rim stitching
  shirt: "#FFF4E0",
  jeans: "#2F4A63",
  sneakers: "#FFFFFF",
  eye: "#3B2416",
  mouth: "#8E3B32",
  tongue: "#F07A84",
  blush: "#F08F86", // 45% opacity
  freckles: "#C98A5E", // 70% opacity
} as const;

/** One line of speech: Kazakh first (large), Russian translation under it (small, optional). */
export interface AidosLine {
  kk: string;
  ru: string;
}

/**
 * Speech rules: always «Сіз», short simple phrases, no slang, no long dash, English words only from passed lessons.
 * Kazakh lines were written by an AI and need a native speaker's review.
 */
export const AIDOS_LINES = {
  hi: { kk: "Сәлеметсіз бе! Мен Айдоспын. Бүгін бірге үйренеміз бе?", ru: "Здравствуйте! Я Айдос. Сегодня будем учиться вместе?" },
  welcomeBack: { kk: "Қайта келгеніңізге қуаныштымын! Анам Сауле де сізді сұрады.", ru: "Рад, что Вы вернулись! Моя мама Сауле тоже о Вас спрашивала." },
  correct: { kk: "Тамаша! Сіз өте жақсы жасадыңыз!", ru: "Отлично! У Вас прекрасно получилось!" },
  mistake: { kk: "Ештеңе етпейді, мен де қателесемін. Қайтадан байқап көрейік.", ru: "Ничего страшного, я тоже ошибаюсь. Попробуем ещё раз." },
  think: { kk: "Бір минут, ойланайын.", ru: "Одну минутку, подумаю." },
  lessonDone: { kk: "Сізбен мақтанамын! Сабақты аяқтадыңыз.", ru: "Я горжусь Вами! Вы закончили урок." },
  results: { kk: "Қараңызшы, қанша жаттықтыңыз! Жалғастырайық.", ru: "Посмотрите, сколько Вы позанимались! Продолжим." },
  noProgress: { kk: "Бастауға болады. Алғашқы сабақ қысқа ғана.", ru: "Можно начинать. Первый урок совсем короткий." },
  certificate: { kk: "Құттықтаймын! Сіз сертификат алдыңыз.", ru: "Поздравляю! Вы получили сертификат." },
  certificateLocked: { kk: "Сертификат алу үшін деңгейдің барлық сабағын аяқтаңыз. Мен қасыңыздамын.", ru: "Чтобы получить сертификат, пройдите все уроки уровня. Я рядом." },
  chatIntro: { kk: "Менімен ағылшынша сөйлесіңіз. Қателесуден қорықпаңыз.", ru: "Говорите со мной по-английски. Не бойтесь ошибаться." },
  practice: { kk: "Бүгін 10 минут жаттығайық. Қатені қазақша түсіндіремін.", ru: "Позанимаемся сегодня 10 минут. Ошибки объясню по-казахски." },
} as const satisfies Record<string, AidosLine>;

/** Aidos sometimes asks the learner for help. `kkWord` is the Kazakh word from a passed lesson. */
export function aidosAsks(kkWord: string): AidosLine {
  return {
    kk: `Маған көмектесіңізші: «${kkWord}» ағылшынша қалай болады?`,
    ru: `Помогите мне, пожалуйста: как будет «${kkWord}» по-английски?`,
  };
}

export const MOOD_FOR = {
  start: "hi",
  correct: "happy",
  mistake: "think",
  thinking: "think",
  lessonDone: "proud",
  levelDone: "proud",
} as const satisfies Record<string, AidosMood>;
