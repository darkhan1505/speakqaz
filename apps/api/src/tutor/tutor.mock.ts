import { CheckResult, checkEnglish } from './rules.js';

export interface Correction {
  original: string;
  corrected: string;
  explanationKk: string;
  pattern?: string;
  type?: string;
  translationKz?: string;
  readingKz?: string;
}

export interface TutorTurn {
  reply: string;
  correction: Correction | null;
  pronunciationTips?: string[];
  /** Kazakh translation of `reply` (LLM only). */
  replyKk?: string;
  /** How to say the learner's Kazakh sentence in simple English (LLM only). */
  hintEn?: string;
  /** Short Kazakh praise when the sentence was correct (LLM only). */
  praiseKz?: string;
  /** Ask the learner to repeat the corrected phrase. */
  askRepeat?: boolean;
  /** help = the learner asked how to say something (Kazakh/Russian input) */
  mode?: 'dialog' | 'help';
  /** what a Kazakh/Russian input was: a question to Aidos, an answer, a translation request */
  intent?: 'english' | 'question_to_aidos' | 'answer_in_kazakh' | 'translate_request';
  /** Aidos's Kazakh answer to a question (intent question_to_aidos) */
  answerKz?: string;
  /** Up to 3 tappable English answers. */
  quickReplies?: string[];
}

export const TOPICS = ['intro', 'cafe', 'travel', 'university', 'school', 'family'] as const;
export type Topic = (typeof TOPICS)[number];

export const GREETINGS: Record<Topic, string> = {
  intro: "Hi! I'm Aidos. What is your name?",
  cafe: "Hello! Welcome to our cafe. What do you want to eat?",
  travel: "Hi! Let's go on a trip. Where do you want to go?",
  university: "Hello! Let's talk about big school. What do you want to learn?",
  school: "Hi! Let's talk about school. What is your favourite subject?",
  family: "Hi! Let's talk about your family. Who is in your family?",
};

const QUESTIONS: Record<Topic, string[]> = {
  intro: ['How old are you?', 'What do you like to play?', 'What is your favourite colour?', 'Do you have a pet?'],
  cafe: ['Do you like juice?', 'Do you want a cake?', 'What is your favourite food?', 'Is it hot or cold?'],
  travel: ['How do you go there?', 'Who goes with you?', 'What do you see there?', 'Do you like trains?'],
  university: ['Do you like books?', 'What do you want to be?', 'Do you like math?', 'Who is your teacher?'],
  school: ['Who is your teacher?', 'What is in your bag?', 'Do you like to read?', 'Who is your best friend?'],
  family: ['How many people are in your family?', 'Do you have a brother or a sister?', 'What is your mother like?', 'Do you love your grandma?'],
};

const ACKS = ['Great!', 'Nice!', 'Good job!', 'Wow, cool!', 'I see!'];

const HARD_WORDS: Record<string, string> = {
  the: '«the» сөзінде тілді тістің арасына қойып айт: «ðə».',
  three: '«three» сөзінде «th» дыбысын тілді тістің арасына қойып айт.',
  thank: '«thank» сөзінде «th» дыбысын тілді тістің арасына қойып айт.',
  red: '«red» сөзіндегі «r» дыбысын қазақша «р» сияқты қатты тербемей, жұмсақ айт.',
  water: '«water» сөзіндегі «w» дыбысын еріндеріңді дөңгелектеп айт.',
  school: '«school» сөзін «скул» деп созыңқы «u:» дыбысымен айт.',
  friend: '«friend» сөзінде «ie» дыбысы қысқа «е» болып естіледі.',
};

function tipsFor(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z']+/)
    .filter((w) => HARD_WORDS[w])
    .filter((w, i, a) => a.indexOf(w) === i)
    .slice(0, 2)
    .map((w) => HARD_WORDS[w]);
}

/** Deterministic tutor reply: rule-based correction (if any) + canned follow-up question for the topic. */
export function ruleTutorTurn(topic: Topic, text: string, userMsgCount: number, check: CheckResult = checkEnglish(text)): TutorTurn {
  const qs = QUESTIONS[topic];
  const q = qs[userMsgCount % qs.length];
  const tips = tipsFor(text);
  if (check.status === 'non-english') {
    return { reply: `Try in English, please! ${q}`, correction: null };
  }
  let correction: Correction | null = null;
  if (check.status === 'corrected') {
    const f = check.fixes[0];
    correction = { original: check.original, corrected: check.corrected, explanationKk: f.explanationKk, pattern: f.pattern };
  }
  const ack = correction ? 'Good try!' : ACKS[userMsgCount % ACKS.length];
  return { reply: `${ack} ${q}`, correction, ...(tips.length ? { pronunciationTips: tips } : {}) };
}

/** @deprecated kept for compatibility: same as ruleTutorTurn. */
export const mockTutorTurn = ruleTutorTurn;
