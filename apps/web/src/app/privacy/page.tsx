import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Құпиялылық саясаты / Политика конфиденциальности - SpeakQaz",
  description: "SpeakQaz қандай деректерді жинайды және не үшін. Какие данные собирает SpeakQaz и зачем.",
};

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h3 className="text-[18px] font-extrabold">{title}</h3>
      <div className="mt-2 space-y-2 text-[15px] leading-relaxed text-foreground/85">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  const contactKk = CONTACT ? <a className="font-semibold text-primary underline" href={`mailto:${CONTACT}`}>{CONTACT}</a> : "сайттағы «Бізбен байланысу» батырмасы арқылы (пилот кезеңінде байланыс электрондық поштасы жақын арада жарияланады)";
  const contactRu = CONTACT ? <a className="font-semibold text-primary underline" href={`mailto:${CONTACT}`}>{CONTACT}</a> : "через кнопку «Бізбен байланысу» на сайте (контактный email будет опубликован в ближайшее время, на время пилота)";
  return (
    <main className="mx-auto w-full max-w-[760px] px-5 pb-24 pt-8 lg:px-8">
      <Link href="/" className="text-[14px] font-semibold text-primary">← SpeakQaz</Link>
      <h1 className="mt-4 text-[30px] font-black tracking-tight">Құпиялылық саясаты</h1>
      <p className="mt-1 text-[14px] text-muted-foreground">
        <a href="#ru" className="font-semibold text-primary underline">Русский вариант ниже</a> · 2026
      </p>

      <article lang="kk" id="kk">
        <Section title="Қандай деректерді жинаймыз">
          <ul className="list-disc space-y-1 pl-5">
            <li>Атыңыз және электрондық пошта мекенжайыңыз (тіркелу кезінде).</li>
            <li>Құпия сөзіңіз: біз оны ашық түрде сақтамаймыз, тек қорғалған (хэштелген) түрде.</li>
            <li>Оқу барысы: өткен сабақтар, жауаптар, ұпай (XP), күн қатарынан оқу сериясы, деңгей.</li>
            <li>AI тәлімгерге жазған хабарламаларыңыз бен Айдостың жауаптары, қателер тізімі.</li>
          </ul>
        </Section>
        <Section title="Не үшін">
          <p>Тіркеліп кіру, оқу барысын сақтау, ілгерілеуді көрсету, қателер бойынша кеңес беру және қызметті жақсарту үшін. Деректерді жарнама үшін сатпаймыз және үшінші тұлғаларға бермейміз (төмендегі AI бөлімін қараңыз).</p>
        </Section>
        <Section title="AI тәлімгер және Anthropic">
          <p>AI тәлімгермен әңгімеде жазған хабарламаңыз (және оқу деңгейіңіз бен өткен сабақтардағы сөздер тізімі) жауап дайындау үшін Anthropic API қызметіне жіберіледі. Хабарламаларға аты-жөніңізді, телефоныңызды, мекенжайыңызды және басқа жеке мәліметтерді жазбаңыз.</p>
        </Section>
        <Section title="Деректерді сақтау және жою">
          <p>Деректер қорғалған дерекқорда сақталады. Аккаунтыңызды және оған байланысты барлық деректерді (прогресс, хабарламалар) жою үшін бізге жазыңыз: {contactKk}. Тіркелгі email-ыңыздан жазсаңыз болғаны.</p>
        </Section>
        <Section title="Байланыс">
          <p>Сұрақтар болса, {contactKk}.</p>
        </Section>
      </article>

      <hr className="my-10 border-border" />

      <article lang="ru" id="ru">
        <h2 className="text-[30px] font-black tracking-tight">Политика конфиденциальности</h2>
        <Section title="Какие данные мы собираем">
          <ul className="list-disc space-y-1 pl-5">
            <li>Имя и адрес электронной почты (при регистрации).</li>
            <li>Пароль: мы не храним его в открытом виде, только в защищённом (хэшированном).</li>
            <li>Прогресс обучения: пройденные уроки, ответы, очки (XP), серия дней, уровень.</li>
            <li>Ваши сообщения AI-наставнику и ответы Айдоса, список ошибок.</li>
          </ul>
        </Section>
        <Section title="Зачем">
          <p>Чтобы вы могли войти в аккаунт, сохранять и видеть прогресс, получать подсказки по ошибкам и чтобы мы улучшали сервис. Мы не продаём данные и не передаём их третьим лицам для рекламы (про AI см. ниже).</p>
        </Section>
        <Section title="AI-наставник и Anthropic">
          <p>Сообщения, которые вы пишете в разговоре с AI-наставником (а также ваш уровень и список слов из пройденных уроков), отправляются в Anthropic API, чтобы сформировать ответ. Не пишите в сообщениях полное имя, телефон, адрес и другие личные данные.</p>
        </Section>
        <Section title="Хранение и удаление">
          <p>Данные хранятся в защищённой базе данных. Чтобы удалить аккаунт и все связанные данные (прогресс, сообщения), напишите нам: {contactRu}. Достаточно написать с email, указанного при регистрации.</p>
        </Section>
        <Section title="Контакты">
          <p>По любым вопросам: {contactRu}.</p>
        </Section>
      </article>
    </main>
  );
}
