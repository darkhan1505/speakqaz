/**
 * Deterministic checker for the most common English mistakes of Kazakh speakers.
 * Runs BEFORE any LLM call; explanations are in Kazakh.
 */
export interface RuleFix {
  pattern: string;
  explanationKk: string;
}

export interface CheckResult {
  status: 'corrected' | 'clean' | 'unsure' | 'non-english';
  original: string;
  corrected: string;
  fixes: RuleFix[];
  words: number;
}

interface Rule {
  re: RegExp;
  fix: (m: RegExpExecArray) => string;
  pattern: string;
  kk: string;
}

const BASE_VERBS = ['go', 'like', 'love', 'eat', 'drink', 'play', 'read', 'write', 'see', 'have', 'want', 'speak', 'study', 'watch', 'learn', 'need', 'know', 'live', 'do', 'make', 'take', 'work', 'live', 'help', 'come', 'walk', 'cook', 'sing', 'draw', 'run', 'swim', 'sleep', 'buy', 'visit', 'wake'];
const V = BASE_VERBS.join('|');
const SUBJ_PRON = 'I|you|we|they|he|she';

export function thirdPerson(v: string): string {
  v = v.toLowerCase();
  if (v === 'go') return 'goes';
  if (v === 'have') return 'has';
  if (v === 'do') return 'does';
  if (/(s|sh|ch|x|z)$/.test(v)) return `${v}es`;
  if (/[^aeiou]y$/.test(v)) return `${v.slice(0, -1)}ies`;
  return `${v}s`;
}

const IRREG_PAST: Record<string, string> = {
  go: 'went', eat: 'ate', see: 'saw', have: 'had', do: 'did', come: 'came', make: 'made', buy: 'bought', take: 'took', read: 'read',
  write: 'wrote', drink: 'drank', run: 'ran', swim: 'swam', sleep: 'slept', speak: 'spoke', sing: 'sang', wake: 'woke', draw: 'drew', know: 'knew',
};
export function past(v: string): string {
  v = v.toLowerCase();
  if (IRREG_PAST[v]) return IRREG_PAST[v];
  if (/e$/.test(v)) return `${v}d`;
  if (/[^aeiou]y$/.test(v)) return `${v.slice(0, -1)}ied`;
  return `${v}ed`;
}
const PAST_TO_BASE: Record<string, string> = Object.fromEntries(Object.entries(IRREG_PAST).map(([b, p]) => [p, b]));

const IRREG_PLURAL: Record<string, string> = { child: 'children', man: 'men', woman: 'women', foot: 'feet', tooth: 'teeth', mouse: 'mice', person: 'people', fish: 'fish', sheep: 'sheep' };
export function plural(n: string): string {
  n = n.toLowerCase();
  if (IRREG_PLURAL[n]) return IRREG_PLURAL[n];
  if (/(s|sh|ch|x|z)$/.test(n)) return `${n}es`;
  if (/[^aeiou]y$/.test(n)) return `${n.slice(0, -1)}ies`;
  return `${n}s`;
}

const COUNT_NOUNS = ['cat', 'dog', 'book', 'pen', 'pencil', 'bag', 'apple', 'egg', 'orange', 'banana', 'brother', 'sister', 'friend', 'car', 'house', 'ball', 'boy', 'girl', 'child', 'man', 'woman', 'bird', 'horse', 'cow', 'table', 'chair', 'desk', 'phone', 'computer', 'bike', 'bus', 'teacher', 'student', 'pupil', 'doctor', 'driver', 'engineer', 'nurse', 'cook', 'farmer', 'dentist', 'lawyer', 'sandwich', 'cake', 'notebook', 'ruler', 'tree', 'flower', 'city', 'school', 'family', 'sister', 'umbrella', 'idea', 'hour'];
const NOUN_RE = COUNT_NOUNS.join('|');
const PROFESSIONS = 'teacher|student|pupil|doctor|driver|engineer|nurse|cook|farmer|dentist|lawyer|boy|girl|child|man|woman';
const BE_SUBJ_MAP: Record<string, string> = { i: 'am', you: 'are', we: 'are', they: 'are', he: 'is', she: 'is', it: 'is' };

const DET = 'a|an|the|my|your|his|her|our|their|this|that|some|any|one|two|three|no|many|every';
const TIME_WORDS = /\b(every|today|yesterday|tomorrow|morning|evening|night|day|week|always|often|usually|sometimes|never|now|at|on|in)\b/i;

const RULES: Rule[] = [
  // --- be: agreement and missing copula ---
  { re: /\b(I) (is|are)\b/i, fix: () => 'I am', pattern: 'I am (to be)',
    kk: '«I» сөзімен әрқашан «am» айтамыз: «I am». «Is» тек «he, she, it» үшін.' },
  { re: /\b(he|she|it) (am|are)\b/i, fix: (m) => `${m[1]} is`, pattern: 'he/she/it + is',
    kk: '«He, she, it» сөздерімен «is» қолданамыз: «She is».' },
  { re: /\b(we|you|they) (is|am)\b/i, fix: (m) => `${m[1]} are`, pattern: 'plural + are',
    kk: '«We, you, they» сөздерімен «are» қолданамыз: «They are».' },
  { re: /\b(my|his|her|our|their) name (?!is\b|was\b)(?=[A-Za-z])/i, fix: (m) => `${m[1]} name is `, pattern: 'missing «is»',
    kk: 'Ағылшын тілінде «is/am/are» міндетті: «My name is Aruzhan». Қазақшадағыдай жіберіп кетпеңіз.' },
  { re: /\b(me|i) name (is)\b/i, fix: () => 'my name is', pattern: 'my name is',
    kk: '«Менің атым...» деп айту үшін «My name is...» дейміз («Me name» емес).' },
  { re: /\bmy name (am|are)\b/i, fix: () => 'my name is', pattern: 'my name is',
    kk: '«Менің атым...» деп айту үшін «My name is...» дейміз.' },
  { re: /\b(I|you|we|they|he|she|it) (?=(from|happy|sad|fine|good|great|tired|hungry|thirsty|ready|angry|sick|kind|nice|big|small|a|an)\b)/i,
    fix: (m) => `${m[1]} ${BE_SUBJ_MAP[m[1].toLowerCase()]} `, pattern: 'missing copula',
    kk: 'Ағылшынша сөйлемде «am / is / are» болуы керек: «I am from Almaty», «She is a teacher». Қазақшада бұл сөз түсіп қалады, ал ағылшынша түспейді.' },
  { re: /\b(I|you|we|they|he|she|it) (?=\d+ years?\b)/i,
    fix: (m) => `${m[1]} ${BE_SUBJ_MAP[m[1].toLowerCase()]} `, pattern: 'age with am',
    kk: 'Жасты айтқанда «am/is/are» керек: «I am 9 years old».' },
  { re: /\b(I|you|we|they|he|she) (have|has) (\d+) years? old\b/i,
    fix: (m) => `${m[1]} ${BE_SUBJ_MAP[m[1].toLowerCase()]} ${m[3]} years old`, pattern: 'age with am',
    kk: 'Жасты айтқанда «have» емес, «I am ... years old» дейміз.' },
  { re: /\b(I am|I'm|he is|she is|we are|they are) (\d+) year old\b/i, fix: (m) => `${m[1]} ${m[2]} years old`, pattern: 'years old',
    kk: 'Жасты айтқанда «years old» дейміз («year» емес): «I am 9 years old».' },
  // --- "I am agree" family ---
  { re: /\b(I am|I'm) (agree|like|love|want|know|think|live|study|have|go|play|need|understand|speak|learn|work)\b/i,
    fix: (m) => `I ${m[2]}`, pattern: 'I am agree',
    kk: '«Agree», «like», «live» сияқты сөздер өздері етістік, сондықтан «am» қоспаймыз: «I agree», «I like».' },
  // --- subject-verb: third person -s ---
  { re: new RegExp(`\\b(he|she|it) (don't|do not) (?=\\w)`, 'i'), fix: (m) => `${m[1]} doesn't `, pattern: "doesn't",
    kk: '«He, she, it» сөздерімен болымсыздықта «doesn\'t» қолданамыз: «She doesn\'t like».' },
  { re: new RegExp(`\\b(he|she|it) (${V})\\b`, 'i'), fix: (m) => `${m[1]} ${thirdPerson(m[2])}`, pattern: 'third person -s',
    kk: '«He, she, it» сөздерінен кейін етістікке «-s» жалғанады: «She likes», «He has», «He goes».' },
  { re: new RegExp(`\\b(my (?:mother|father|sister|brother|friend|teacher|grandmother|grandfather|mom|mum|dad|cat|dog|family)|the (?:cat|dog|teacher|boy|girl)) (${V})\\b`, 'i'),
    fix: (m) => `${m[1]} ${thirdPerson(m[2])}`, pattern: 'third person -s',
    kk: 'Бір адам не бір зат туралы айтқанда етістікке «-s» жалғанады: «My mother likes tea».' },
  { re: /\b(he|she|it) haves\b/i, fix: (m) => `${m[1]} has`, pattern: 'third person -s',
    kk: '«Have» сөзінің «he, she, it» түрі: «has»: «He has a dog».' },
  { re: /\b(does|doesn't|do|don't|can|can't|cannot|will|won't|must|should|didn't) (not )?(likes|plays|eats|goes|has|loves|reads|sees|wants|lives|makes|knows|speaks|studies|works|helps|drinks|watches|learns)\b/i,
    fix: (m) => {
      const w = m[3].toLowerCase();
      const base = w === 'goes' ? 'go' : w === 'has' ? 'have' : w === 'studies' ? 'study' : w === 'watches' ? 'watch' : w.replace(/s$/, '');
      return `${m[1]} ${m[2] ?? ''}${base}`;
    }, pattern: 'do/does + base verb',
    kk: '«Do/does/can/will» сөздерінен кейін етістік түбір күйінде тұрады, «-s» жалғанбайды: «She doesn\'t like».' },
  { re: /\b(didn't|did not|did) (went|ate|saw|had|came|made|bought|took|wrote|drank|ran|spoke|knew)\b/i,
    fix: (m) => `${m[1]} ${PAST_TO_BASE[m[2].toLowerCase()]}`, pattern: 'did + base verb',
    kk: '«Did/didn\'t» сөзінен кейін етістік түбір күйінде тұрады: «I didn\'t go» («I didn\'t went» емес).' },
  // --- past tense markers ---
  { re: new RegExp(`\\b(yesterday|last (?:night|week|year|summer|month|weekend)) (${SUBJ_PRON}) (${V})\\b`, 'i'),
    fix: (m) => `${m[1]} ${m[2]} ${past(m[3])}`, pattern: 'past simple',
    kk: '«Yesterday», «last week» сөздері өткен шақты білдіреді, етістікті өткен шақта айтамыз: «I went», «I played».' },
  { re: new RegExp(`\\b(${SUBJ_PRON}) (${V})((?: \\w+){0,3}) (yesterday|last (?:night|week|year|summer|month|weekend))\\b`, 'i'),
    fix: (m) => `${m[1]} ${past(m[2])}${m[3]} ${m[4]}`, pattern: 'past simple',
    kk: '«Yesterday», «last week» сөздері өткен шақты білдіреді, етістікті өткен шақта айтамыз: «I went», «I played».' },
  // --- articles ---
  { re: /\b(a) ((?!uni|use|usu|eu|one|once|hour)[aeiou]\w*)/i, fix: (m) => `an ${m[2]}`, pattern: 'a / an',
    kk: 'Дауысты дыбыстан басталатын сөздің алдында «a» емес, «an» айтамыз: «an apple».' },
  { re: /\b(an) ((?![aeiou]|hour|honest|honour)\w+)/i, fix: (m) => `a ${m[2]}`, pattern: 'a / an',
    kk: 'Дауыссыз дыбыстан басталатын сөздің алдында «an» емес, «a» айтамыз: «a book».' },
  { re: new RegExp(`\\b(I have|I see|I want|I need|this is|that is|it is|he is|she is|I am|I'm|there is|we have|I like) (?!(?:${DET})\\b)(${NOUN_RE})\\b(?!s)`, 'i'),
    fix: (m) => `${m[1]} ${/^[aeiou]/i.test(m[2]) ? 'an' : 'a'} ${m[2]}`, pattern: 'missing article',
    kk: 'Ағылшын тілінде жекеше зат есімнің алдында «a/an» тұрады (қазақшада мұндай сөз жоқ): «I have a cat», «She is a teacher».' },
  // --- plurals ---
  { re: new RegExp(`\\b(two|three|four|five|six|seven|eight|nine|ten|many|some|few|\\d+) (${NOUN_RE})\\b(?!s|\\w)`, 'i'),
    fix: (m) => `${m[1]} ${plural(m[2])}`, pattern: 'plural -s',
    kk: 'Екіден көп зат болса, зат есімге «-s» жалғанады: «two cats», «three books». Қазақша «екі мысық» дейміз, ағылшынша «-s» керек.' },
  { re: /\b(childs|mans|womans|peoples|foots|tooths|mouses|childrens|sheeps)\b/i,
    fix: (m) => ({ childs: 'children', childrens: 'children', mans: 'men', womans: 'women', peoples: 'people', foots: 'feet', tooths: 'teeth', mouses: 'mice', sheeps: 'sheep' })[m[1].toLowerCase()] as string,
    pattern: 'irregular plural',
    kk: 'Кейбір сөздердің көпше түрі ерекше: child → children, man → men, woman → women, foot → feet.' },
  // --- verb patterns ---
  { re: /\b(want|need|like|love) (go|play|eat|read|learn|speak|study|drink|watch|sleep|see|be|buy|visit|help|swim|sing|draw|cook|run|walk|come|have|make)\b/i,
    fix: (m) => `${m[1]} to ${m[2]}`, pattern: 'want to',
    kk: '«Want/need» сөзінен кейін «to» керек: «I want to go». Қазақшадағы «-ғым келеді» ағылшынша «want to».' },
  { re: /\bgo to (home|there|here)\b/i, fix: (m) => `go ${m[1]}`, pattern: 'go home',
    kk: '«Home», «there», «here» сөздерінің алдында «to» қойылмайды: «I go home».' },
  { re: /\bI very (like|love)\b/i, fix: (m) => `I really ${m[1]}`, pattern: 'very like',
    kk: '«Very» етістіктің алдына қойылмайды. «I really like» немесе «I like it very much» деп айтыңыз.' },
  { re: /\bmore (better|bigger|faster|taller|smaller|easier)\b/i, fix: (m) => m[1], pattern: 'comparative',
    kk: '«Better, bigger» сөздерінде «more» қосылмайды: «better» дегеннің өзі салыстырмалы шырай.' },
  { re: /\b(Where|What|When|Why|Who|How) (you|they|we) (live|go|like|eat|play|study|want|have|come|work|read|do)\b/i,
    fix: (m) => `${m[1]} do ${m[2]} ${m[3]}`, pattern: 'question with do',
    kk: 'Сұрақ сөзінен кейін «do/does» керек: «Where do you live?».' },
  { re: /\b(Where|What|When|Why|Who|How) (he|she) (live|go|like|eat|play|study|want|have|come|work|read|do)\b/i,
    fix: (m) => `${m[1]} does ${m[2]} ${m[3]}`, pattern: 'question with does',
    kk: '«He/she» үшін сұрақта «does» керек, етістік түбір күйінде: «Where does she live?».' },
  { re: /^how old (you|he|she|they|we)\b(?!\s+(am|are|is))/i,
    fix: (m) => `How old ${BE_SUBJ_MAP[m[1].toLowerCase()] === 'am' ? 'am' : BE_SUBJ_MAP[m[1].toLowerCase()]} ${m[1]}`, pattern: 'how old are you',
    kk: 'Жасты сұрағанда «How old are you?» дейміз: «are» қалмауы керек.' },
  // --- spelling/caps ---
  { re: /(^|[\s.!?,])i\b(?!['’])/, fix: (m) => `${m[1]}I`, pattern: 'capital I',
    kk: '«I» (мен) сөзі әрқашан бас әріппен жазылады.' },
];

function keepCase(orig: string, rep: string): string {
  return /^[A-Z]/.test(orig) && /^[a-z]/.test(rep) ? rep[0].toUpperCase() + rep.slice(1) : rep;
}

const SOV_VERBS = 'go|like|love|eat|drink|play|read|write|see|have|want|speak|study|watch|learn|need|know|live|make|take|cook|buy|visit|help|draw|sing';
const NOT_OBJECT = /^(do|does|don't|doesn't|can|can't|will|am|are|is|not|always|often|usually|never|sometimes|also|really|very|to|and|but|or|because)$/i;
const SOV_RE = new RegExp(`^(${SUBJ_PRON}) ((?:[\\w']+ ){1,3}?)(${SOV_VERBS})([.!?]*)$`, 'i');

/** "I milk drink" -> "I drink milk" (Kazakh SOV order). Returns null if not applicable. */
function fixSov(text: string): string | null {
  const m = SOV_RE.exec(text.trim());
  if (!m) return null;
  const objWords = m[2].trim().split(/\s+/);
  if (objWords.some((w) => NOT_OBJECT.test(w) || new RegExp(`^(${V})$`, 'i').test(w)) || TIME_WORDS.test(m[2])) return null;
  const subj = m[1];
  const verbBase = m[3].toLowerCase();
  const third = /^(he|she)$/i.test(subj);
  let obj = objWords.join(' ');
  let verb = third ? thirdPerson(verbBase) : verbBase;
  if (verbBase === 'go') {
    obj = obj.replace(/^to /i, '');
    obj = /^(home|there|here)$/i.test(obj) ? obj : `to ${obj}`;
  } else if (verbBase === 'live') verb += ' in';
  return `${subj} ${verb} ${obj}${m[4] || ''}`;
}

const END_VERB = new RegExp(`\\b(${SOV_VERBS})[.!?]*$`, 'i');

export function checkEnglish(input: string): CheckResult {
  const original = input.trim().replace(/\s+/g, ' ');
  const words = original.split(/\s+/).filter(Boolean).length;
  const letters = original.match(/\p{L}/gu) ?? [];
  const latin = original.match(/[A-Za-z]/g) ?? [];
  if (letters.length && latin.length / letters.length < 0.5) {
    return { status: 'non-english', original, corrected: original, fixes: [], words };
  }
  let cur = original;
  const fixes: RuleFix[] = [];
  const seen = new Set<string>();
  const sov = fixSov(cur);
  if (sov && sov !== cur) {
    cur = sov;
    fixes.push({ pattern: 'word order', explanationKk: 'Ағылшын тілінде сөйлем тәртібі: Бастауыш + етістік + толықтауыш («I drink milk»). Қазақшадағыдай етістік соңында тұрмайды.' });
    seen.add('word order');
  }
  for (const rule of RULES) {
    for (let i = 0; i < 3; i++) {
      const m = rule.re.exec(cur);
      if (!m) break;
      const next = cur.slice(0, m.index) + keepCase(m[0], rule.fix(m)) + cur.slice(m.index + m[0].length);
      if (next === cur) break;
      cur = next;
      if (!seen.has(rule.pattern)) {
        seen.add(rule.pattern);
        fixes.push({ pattern: rule.pattern, explanationKk: rule.kk });
      }
    }
  }
  if (cur !== original) return { status: 'corrected', original, corrected: cur, fixes, words };
  // Verb stuck at the end of an unrecognised word-order slip: let the LLM look at it.
  if (END_VERB.test(original) && words >= 3 && !/^(I|you|we|they|he|she)\s+(\w+\s+)*?(to|and)\s/i.test(original) && /^(I|you|we|they|he|she)\b/i.test(original) && SOV_RE.test(original)) {
    return { status: 'unsure', original, corrected: original, fixes: [], words };
  }
  return { status: 'clean', original, corrected: original, fixes: [], words };
}
