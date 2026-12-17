import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/auth/password.js';
import { seedContent } from './seed-lessons.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

type V = [en: string, kk: string, example?: string];
interface L {
  id: string; title: string; titleKk: string; topic: string; level: 'A1' | 'A2'; durationMin: number;
  videoUrl?: string; vocab: V[];
  fill: { sentence: string; promptKk: string; options: string[]; answer: string };
  extraChoice?: { prompt: string; promptKk: string; options: string[]; answer: string };
}

const LESSONS: L[] = [
  { id: 'greetings', title: 'Greetings', titleKk: 'Сәлемдесу', topic: 'greetings', level: 'A1', durationMin: 8,
    videoUrl: 'https://www.youtube.com/embed/tVlcKp3bWH8',
    vocab: [['Hello', 'Сәлем', 'Hello, I am Aruzhan.'], ['My name is', 'Менің атым —', 'My name is Dana.'], ['Good morning', 'Қайырлы таң', 'Good morning, teacher!'],
      ['Goodbye', 'Сау бол', 'Goodbye, my friend!'], ['Thank you', 'Рақмет', 'Thank you, mom.'], ['Nice to meet you', 'Танысқаныма қуаныштымын', 'Nice to meet you, Ali.']],
    fill: { sentence: '___ name is Aruzhan.', promptKk: 'Бос орынға дұрыс сөзді қой. «My» — менің.', options: ['My', 'I', 'Me'], answer: 'My' },
    extraChoice: { prompt: 'What do you say to a friend when you leave?', promptKk: 'Досыңмен қоштасқанда не дейсің?', options: ['Good morning', 'Goodbye', 'My name is'], answer: 'Goodbye' } },
  { id: 'family', title: 'My Family', titleKk: 'Менің отбасым', topic: 'family', level: 'A1', durationMin: 9,
    vocab: [['Mother', 'Ана', 'This is my mother.'], ['Father', 'Әке', 'My father is tall.'], ['Sister', 'Әпке / қарындас', 'I have a sister.'],
      ['Brother', 'Аға / іні', 'My brother is funny.'], ['Grandmother', 'Әже', 'I love my grandmother.'], ['Family', 'Отбасы', 'I love my family.']],
    fill: { sentence: 'I love my ___ and my father.', promptKk: 'Бос орынды толтыр. Ана — mother.', options: ['mother', 'table', 'red'], answer: 'mother' },
    extraChoice: { prompt: 'How do you say «My family is big»?', promptKk: '«Менің отбасым үлкен» қалай айтылады?', options: ['My family is big.', 'My family big.', 'I family is big.'], answer: 'My family is big.' } },
  { id: 'colors', title: 'Colors', titleKk: 'Түстер', topic: 'colors', level: 'A1', durationMin: 7,
    vocab: [['Red', 'Қызыл', 'The apple is red.'], ['Blue', 'Көк', 'The sky is blue.'], ['Green', 'Жасыл', 'The grass is green.'],
      ['Yellow', 'Сары', 'The banana is yellow.'], ['White', 'Ақ', 'Snow is white.'], ['Black', 'Қара', 'The cat is black.']],
    fill: { sentence: 'The apple is ___.', promptKk: 'Алма қызыл. Бос орынды толтыр.', options: ['red', 'blue', 'white'], answer: 'red' } },
  { id: 'school-bag', title: 'My School Bag', titleKk: 'Мектеп қобдишасы', topic: 'school', level: 'A1', durationMin: 10,
    vocab: [['Book', 'Кітап', 'I read a book.'], ['Pen', 'Қалам', 'I have a blue pen.'], ['Pencil', 'Қарындаш', 'This is my pencil.'],
      ['Bag', 'Сөмке', 'My bag is red.'], ['Notebook', 'Дәптер', 'Open your notebook.'], ['Ruler', 'Сызғыш', 'I draw with a ruler.']],
    fill: { sentence: 'I have a ___ in my bag.', promptKk: 'Сөмкеде қарындаш бар.', options: ['pencil', 'dog', 'blue'], answer: 'pencil' },
    extraChoice: { prompt: 'What do you say when the teacher comes in?', promptKk: 'Мұғалім кіргенде не дейсің?', options: ['Good morning, teacher!', 'Goodbye, teacher!', 'My name is teacher.'], answer: 'Good morning, teacher!' } },
  { id: 'animals', title: 'Animals', titleKk: 'Жануарлар', topic: 'animals', level: 'A1', durationMin: 8,
    vocab: [['Cat', 'Мысық', 'The cat is small.'], ['Dog', 'Ит', 'The dog can run.'], ['Bird', 'Құс', 'The bird can fly.'],
      ['Horse', 'Жылқы', 'The horse is fast.'], ['Cow', 'Сиыр', 'The cow gives milk.'], ['Fish', 'Балық', 'The fish can swim.']],
    fill: { sentence: 'A ___ says «meow».', promptKk: 'Мияу деген қай жануар?', options: ['cat', 'cow', 'fish'], answer: 'cat' } },
  { id: 'numbers', title: 'Numbers', titleKk: 'Санақ', topic: 'numbers', level: 'A1', durationMin: 8,
    vocab: [['One', 'Бір', 'I have one nose.'], ['Two', 'Екі', 'I have two eyes.'], ['Three', 'Үш', 'Three cats sleep.'],
      ['Four', 'Төрт', 'A table has four legs.'], ['Five', 'Бес', 'I have five fingers.'], ['Ten', 'Он', 'I have ten toes.']],
    fill: { sentence: 'Two plus two is ___.', promptKk: 'Екі қосу екі — төрт.', options: ['four', 'ten', 'one'], answer: 'four' } },
  { id: 'food', title: 'Food', titleKk: 'Тағам', topic: 'food', level: 'A1', durationMin: 9,
    vocab: [['Apple', 'Алма', 'I eat an apple.'], ['Bread', 'Нан', 'I like bread.'], ['Milk', 'Сүт', 'I drink milk.'],
      ['Water', 'Су', 'Water is good for you.'], ['Cake', 'Торт', 'The cake is sweet.'], ['Egg', 'Жұмыртқа', 'I eat an egg for breakfast.']],
    fill: { sentence: 'I drink ___ in the morning.', promptKk: 'Таңертең сүт ішемін.', options: ['milk', 'bread', 'cake'], answer: 'milk' } },
  { id: 'body', title: 'My Body', titleKk: 'Менің денем', topic: 'body', level: 'A2', durationMin: 9,
    vocab: [['Head', 'Бас', 'My head is round.'], ['Eye', 'Көз', 'I have two eyes.'], ['Ear', 'Құлақ', 'I hear with my ears.'],
      ['Hand', 'Қол', 'Clap your hands!'], ['Leg', 'Аяқ', 'My legs are strong.'], ['Nose', 'Мұрын', 'I smell with my nose.']],
    fill: { sentence: 'I see with my ___.', promptKk: 'Біз көзбен көреміз.', options: ['eyes', 'ears', 'legs'], answer: 'eyes' } },
  { id: 'daily-routine', title: 'My Day', titleKk: 'Күн тәртібі', topic: 'daily routine', level: 'A2', durationMin: 10,
    vocab: [['Wake up', 'Ояну', 'I wake up at seven.'], ['Brush teeth', 'Тіс тазалау', 'I brush my teeth.'], ['Eat breakfast', 'Таңғы ас ішу', 'I eat breakfast at home.'],
      ['Go to school', 'Мектепке бару', 'I go to school by bus.'], ['Do homework', 'Үй тапсырмасын орындау', 'I do my homework.'], ['Go to bed', 'Ұйықтау', 'I go to bed at nine.']],
    fill: { sentence: 'I ___ to school at eight.', promptKk: 'Сегізде мектепке барамын.', options: ['go', 'goes', 'eat'], answer: 'go' } },
  { id: 'weather', title: 'Weather', titleKk: 'Ауа райы', topic: 'weather', level: 'A2', durationMin: 8,
    vocab: [['Sunny', 'Күн ашық', 'It is sunny today.'], ['Rainy', 'Жаңбырлы', 'It is rainy in spring.'], ['Cloudy', 'Бұлтты', 'The sky is cloudy.'],
      ['Windy', 'Желді', 'It is windy outside.'], ['Snowy', 'Қарлы', 'It is snowy in winter.'], ['Cold', 'Суық', 'It is cold today.']],
    fill: { sentence: 'It is ___. Take an umbrella.', promptKk: 'Қолшатыр алу керек. Ауа райы қандай?', options: ['rainy', 'sunny', 'hot'], answer: 'rainy' } },
  { id: 'friends', title: 'Friends', titleKk: 'Достар', topic: 'friends', level: 'A2', durationMin: 9,
    vocab: [['Friend', 'Дос', 'Ali is my friend.'], ['Play', 'Ойнау', 'We play football.'], ['Share', 'Бөлісу', 'I share my toys.'],
      ['Help', 'Көмектесу', 'I help my friend.'], ['Happy', 'Қуанышты', 'I am happy today.'], ['Kind', 'Мейірімді', 'She is kind.']],
    fill: { sentence: 'She is my best ___.', promptKk: 'Ол менің ең жақын досым.', options: ['friend', 'play', 'cold'], answer: 'friend' } },
  { id: 'review', title: 'Review', titleKk: 'Қайталау', topic: 'review', level: 'A2', durationMin: 10,
    vocab: [['Hello', 'Сәлем', 'Hello, friend!'], ['Mother', 'Ана', 'I love my mother.'], ['Red', 'Қызыл', 'I have a red bag.'],
      ['Cat', 'Мысық', 'The cat is on the bed.'], ['Apple', 'Алма', 'I eat an apple.'], ['Happy', 'Қуанышты', 'I am happy!']],
    fill: { sentence: 'I ___ a red apple.', promptKk: 'Менде қызыл алма бар.', options: ['have', 'has', 'is'], answer: 'have' } },
];

function buildExercises(l: L, idx: number) {
  const others = (n: number, exclude: string, pool: string[]) => {
    const p = pool.filter((x) => x !== exclude);
    return [p[(idx + n) % p.length], p[(idx + n + 2) % p.length]];
  };
  const en = l.vocab.map((v) => v[0]);
  const kk = l.vocab.map((v) => v[1]);
  const rot = (arr: string[], correct: string, k: number) => {
    const a = [...arr];
    a.splice(k % 3, 0, correct);
    return a;
  };
  const c0 = l.vocab[0], c4 = l.vocab[4];
  const ex: Record<string, unknown>[] = [
    { type: 'choice', prompt: `How do you say «${c0[1]}» in English?`, promptKk: `«${c0[1]}» дегенді ағылшынша қалай айтады?`,
      options: rot(others(0, c0[0], en), c0[0], idx), answer: c0[0] },
    { type: 'fill', prompt: l.fill.sentence, promptKk: l.fill.promptKk, options: l.fill.options, answer: l.fill.answer },
    { type: 'match', prompt: 'Match the words with their translation', promptKk: 'Сөздерді аудармасымен сәйкестендір',
      pairs: [1, 2, 3, 5].map((i) => ({ left: l.vocab[i][0], right: l.vocab[i][1] })),
      answer: Object.fromEntries([1, 2, 3, 5].map((i) => [l.vocab[i][0], l.vocab[i][1]])) },
    l.extraChoice
      ? { type: 'choice', prompt: l.extraChoice.prompt, promptKk: l.extraChoice.promptKk, options: l.extraChoice.options, answer: l.extraChoice.answer }
      : { type: 'choice', prompt: `What does «${c4[0]}» mean?`, promptKk: `«${c4[0]}» қазақша не білдіреді?`,
          options: rot(others(1, c4[1], kk), c4[1], idx + 1), answer: c4[1] },
  ];
  return ex.map((e, i) => ({ id: `${l.id}-${i + 1}`, ...e }));
}

// [prompt, correct, wrong1, wrong2, level]
const QUESTIONS: [string, string, string, string, string][] = [
  ['What is your name?', 'My name is Aruzhan.', 'I am nine years old.', 'I like apples.', 'A1'],
  ['I ___ a student.', 'am', 'is', 'are', 'A1'],
  ['Which word is a colour?', 'red', 'table', 'run', 'A1'],
  ['The plural of «box» is …', 'boxes', 'boxs', 'boxies', 'A1'],
  ['She ___ to school every day.', 'goes', 'go', 'going', 'A2'],
  ['Which word is a family word?', 'sister', 'window', 'yellow', 'A2'],
  ['I have two ___.', 'cats', 'cat', 'cates', 'A2'],
  ['___ you like milk?', 'Do', 'Does', 'Are', 'A2'],
  ['Yesterday I ___ to the park.', 'went', 'go', 'going', 'B1'],
  ['Choose the correct question.', 'Where do you live?', 'Where you live?', 'Where does you live?', 'B1'],
  ['He is taller ___ his brother.', 'than', 'then', 'that', 'B1'],
  ['If it ___ tomorrow, we will stay at home.', 'rains', 'rain', 'will rain', 'B1'],
  ['I have lived here ___ 2019.', 'since', 'for', 'from', 'B2'],
  ['The film was so ___ that I fell asleep.', 'boring', 'bored', 'bore', 'B2'],
  ['By the time we arrived, the lesson ___.', 'had started', 'has started', 'starts', 'B2'],
];

const daysAgo = (n: number, h = 16) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, 0, 0, 0);
  return d;
};

async function main() {
  const content = await seedContent(prisma);

  // Demo user with some history
  await prisma.user.deleteMany({ where: { email: 'demo@speakqaz.kz' } });
  const user = await prisma.user.create({
    data: {
      name: 'Аружан', email: 'demo@speakqaz.kz', passwordHash: await hashPassword('demo12345'),
      grade: 3, level: 'A2', xp: 188, streak: 4, lastActiveAt: new Date(),
    },
  });
  const scores = [90, 80, 100, 70];
  for (const [i, s] of scores.entries()) {
    const l = LESSONS[i];
    await prisma.lessonProgress.create({ data: { userId: user.id, lessonId: l.id, score: s, completedAt: daysAgo(3 - i) } });
    await prisma.activity.create({
      data: { userId: user.id, kind: 'lesson', topic: l.topic, seconds: l.durationMin * 60, xp: 10 + Math.round(s / 5), createdAt: daysAgo(3 - i) },
    });
  }
  const tutorDays: [number, string, number][] = [[5, 'intro', 6], [3, 'school', 8], [1, 'family', 10], [0, 'cafe', 5]];
  for (const [d, topic, mins] of tutorDays)
    await prisma.activity.create({ data: { userId: user.id, kind: 'tutor', topic, seconds: mins * 60, xp: 0, createdAt: daysAgo(d, 18) } });

  const mk = (topic: string, d: number, msgs: { role: string; text: string; correction?: object }[]) =>
    prisma.tutorSession.create({
      data: {
        userId: user.id, topic, createdAt: daysAgo(d, 18),
        messages: { create: msgs.map((m, i) => ({ role: m.role, text: m.text, correction: m.correction, createdAt: new Date(daysAgo(d, 18).getTime() + i * 30000) })) },
      },
    });
  await mk('intro', 5, [
    { role: 'assistant', text: "Hi! I'm Aidos. What is your name?" },
    { role: 'user', text: 'my name is Aruzhan', correction: undefined },
    { role: 'assistant', text: 'Nice to meet you, Aruzhan! How old are you?' },
  ]);
  await mk('school', 3, [
    { role: 'assistant', text: 'Hi! Let\'s talk about school. What is your favourite subject?' },
    { role: 'user', text: 'She like math', correction: { original: 'She like math', corrected: 'She likes math', explanationKk: '«He, she, it» сөздерінен кейін етістікке «-s» жалғанады: «She likes».' } },
    { role: 'assistant', text: 'Math is fun! Do you like to read?' },
  ]);
  const mistakeRows: [string, string, number][] = [
    ['third person -s', '«He, she, it» сөздерінен кейін етістікке «-s» жалғанады: «She likes».', 3],
    ['third person -s', '«He, she, it» сөздерінен кейін етістікке «-s» жалғанады: «He goes».', 2],
    ['I am (to be)', '«I» сөзімен әрқашан «am» айтамыз: «I am». «Is» тек «he, she, it» үшін.', 1],
    ['a / an', 'Дауысты дыбыстан басталатын сөздің алдында «a» емес, «an» айтамыз: «an apple».', 1],
  ];
  for (const [pattern, explanationKk, d] of mistakeRows)
    await prisma.mistake.create({ data: { userId: user.id, pattern, explanationKk, createdAt: daysAgo(d, 18) } });

  console.log(`Seeded ${content.lessons} lessons, ${content.questions} questions, demo user demo@speakqaz.kz`);
}

main().finally(() => prisma.$disconnect());
