import type { Metadata } from "next";
import Link from "next/link";

import { AgeLink } from "@/components/kids-age";
import { PlushText } from "@/components/plush";
import { TrialPreviews, type AdultRound, type KidRound } from "@/components/trial-lesson";
import { Arrow, ButtonLink, Icon } from "@/components/ui";
import { getLearnHome, getLesson } from "@/lib/data";
import { currentDevice } from "@/lib/device-server";
import { getContinue, getKids, getLibrary } from "@/lib/directions";
import { plural } from "@/lib/plural";

export const metadata: Metadata = { title: "Обучение" };

const DIRECTION_TITLES: Record<string, string> = { alphabet: "Алфавит", adults: "Взрослым", kids: "Детям" };

// «Учиться» по схеме заказчика (2026-11-19, видео из папки «Платформа»): пробный урок (с 2026-11-20 вместо приветствия) → три блока по возрасту
// с ценой → отдельные темы (алфавит, цифры, цвета) с детским и взрослым вариантом → повторение и словарь.
// Цены и число жестов — со схемы заказчика. ponytail: оплаты нет — «Открыть» ведёт в блок; подписку подключить отдельным этапом.
const PRICES = ["3 000 ₽ в месяц", "5 000 ₽ за 2 месяца"];
const BLOCKS = [
  { age: "small" as const, title: "3–5 лет", signs: 115, tone: "a", plush: 4 },
  { age: "big" as const, title: "6–12 лет", signs: 252, tone: "b", plush: 5 },
];
// Темы отдельно (2026-11-19): у каждой — детский вариант (игры, наклейки) и взрослый (жест и пояснение).
const POMPOMS = ["krasnyj", "zheltyj", "zelenyj", "sinij", "rozovyj"];
const TOPICS = [
  { title: "Алфавит", preview: "АБВГ", meta: "33 буквы · 6 групп", kids: "/kids/alphabet", adults: "/alphabet", tone: "c" },
  { title: "Цифры", preview: "123", meta: "10 цифр, от 1 до 10", kids: "/kids/deti-cifry", adults: "/adults/cifry", tone: "d" },
  { title: "Цвета", preview: null, meta: "11 цветов", kids: "/kids/deti-cveta", adults: "/adults/cveta", tone: "a" },
];

/** Карточка темы: превью (пушистые буквы, цифры, помпоны цветов) → название и что внутри → детский и взрослый вход.
 *  Отступы: подпись ↔ значение 6 < части 20–24 ≤ поле 28 < между карточками 32. */
function TopicCard({ t }: { t: (typeof TOPICS)[number] }) {
  const btn = "press inline-flex min-h-12 flex-1 items-center justify-center rounded-full px-5 font-semibold";
  return (
    <div data-tone={t.tone} style={{ "--pad": `var(--plush-${t.tone})` } as React.CSSProperties}
      className="plush-pad topic-card grid h-full grid-rows-[auto_auto_1fr] gap-6 rounded-[28px] bg-surface p-7 shadow-[0_30px_60px_-44px_rgba(29,28,26,0.45)]">
      {/* Три группы: превью → название и состав → входы. */}
      <div aria-hidden="true" className="topic-preview flex h-16 items-end">
        {t.preview
          ? <span className="font-display text-[64px] leading-[0.8] font-semibold tracking-[-0.02em]"><PlushText text={t.preview} /></span>
          : <span className="flex -space-x-3">{POMPOMS.map((c) => (
              // eslint-disable-next-line @next/next/no-img-element -- готовые webp помпонов 256 px
              <img key={c} src={`/pictures/cvet-${c}.webp`} alt="" width={56} height={56} className="size-14" />
            ))}</span>}
      </div>
      <div className="grid gap-1.5">
        <h3 className="m-0 font-display text-[28px] leading-none font-semibold tracking-[-0.02em]">{t.title}</h3>
        <p className="m-0 text-[15px] font-medium tabular-nums opacity-80">{t.meta} · подписка, цена уточняется</p>
      </div>
      <div className="flex gap-2.5 self-end">
        <Link href={t.kids} aria-label={`${t.title} для детей`} className={`${btn} bg-[var(--btn-bg,var(--color-ink))] text-paper hover:brightness-110`}>Детский</Link>
        <Link href={t.adults} aria-label={`${t.title} для взрослых`} className={`${btn} border-[1.5px] border-current hover:bg-[var(--btn-bg,var(--color-ink))] hover:text-paper`}>Взрослый</Link>
      </div>
    </div>
  );
}

// Кнопка — в тон плашки (--btn-bg задаёт вариант), текст светлый; в исходнике — тушью.
const open = "press group inline-flex min-h-[max(48px,13cqw)] w-fit items-center gap-2.5 rounded-full bg-[var(--btn-bg,var(--color-ink))] px-[max(20px,7cqw)] text-[max(15px,4.6cqw)] font-semibold text-paper transition-[filter] hover:brightness-110";

/** Карточка блока — в пропорциях плашки (391:444, без растяжения), все размеры от её ширины (cqw).
 *  Три группы — для кого → сколько жестов (главное) → цена и вход. Правило внутреннего и внешнего:
 *  подпись ↔ значение 1,5 cqw (≈6 px) < между группами (≈26 px) ≤ поле 7,5 cqw (≈30 px) < между карточками 32 px < заголовок раздела → карточки 40 px.
 *  Кегли подобраны так, чтобы группы заполняли высоту плашки, а не разъезжались по краям. */
/** Пушистое число, заголовок обычным шрифтом (с 2026-11-19); у взрослой карточки — надутые глянцевые буквы. */
function BlockCard({ tone, title, plush, signs, action, adult = false }: {
  tone: string; title: string; plush: number; signs: number; action: React.ReactNode; adult?: boolean;
}) {
  return (
    <div data-tone={tone} style={{ "--pad": `var(--plush-${tone})` } as React.CSSProperties}
      className={`plush-pad block-card relative grid content-between rounded-[28px] bg-surface p-[7.5cqw] shadow-[0_30px_60px_-44px_rgba(29,28,26,0.45)] ${adult ? "adult" : "kid-font"}`}>
      {/* Строка заголовка одной высоты во всех карточках — числа соседних карточек на одной линии. */}
      <h3 className={`card-head m-0 flex h-[max(28px,13cqw)] items-end font-display leading-none font-semibold tracking-[-0.02em] tabular-nums whitespace-nowrap ${adult ? "text-[max(24px,10.5cqw)]" : "text-[max(28px,13cqw)]"}`}>
        {/* У взрослой карточки — надутые глянцевые буквы, как на плашках взрослых (заказчик 2026-11-29). */}
        {adult ? <span className="puffy puffy-lg" style={{ "--tile": `var(--plush-${tone})`, "--tile-ink": `var(--ink-${tone})` } as React.CSSProperties}>{title}</span> : title}
      </h3>
      <p className="m-0 grid gap-[1.5cqw]">
        {/* Пушистые цифры: высота цифры 0,78 кегля — при 45 cqw группы заполняют плашку так же, как обычное число. */}
        <span className="card-num plush-num flex text-[max(76px,45cqw)] leading-none"><PlushText text={String(signs)} tone={plush} /></span>
        <span className="text-[max(15px,5.2cqw)] leading-none font-semibold">{plural(signs, ["жест", "жеста", "жестов"])}</span>
      </p>
      <div className="grid gap-[4.5cqw]">
        <Prices />
        {action}
      </div>
    </div>
  );
}

function Prices() {
  return (
    <ul className="m-0 grid list-none p-0 text-[max(14px,4.6cqw)] leading-[1.3] font-medium tabular-nums">
      {PRICES.map((p) => <li key={p}>{p}</li>)}
    </ul>
  );
}

export default async function LearnPage() {
  const device = await currentDevice();
  const [{ topics, dueCount }, last, { categories }, kids] = await Promise.all([
    getLearnHome(device), getContinue(device), getLibrary(device), getKids(device),
  ]);
  const course = (topics.find((t) => t.status === "open") ?? topics[0]).lessons;
  const next = course.find((l) => !l.completed);
  // Пробный урок — первое, с чего начинается каждое направление: первый урок взрослого курса и первая игра первой детской темы.
  const firstLesson = course[0];
  const kidsTopic = kids.find((t) => t.status === "open");
  const kidsGame = kidsTopic?.stations[0];
  // Пробный урок — три настоящих жеста: наклейки первой детской темы и жесты первого взрослого урока. В проверке варианты —
  // только эти три (человек их только что видел), порядок сдвигается от раунда к раунду: без случайности, разметка сервера и браузера совпадает.
  const rotate = <T,>(xs: T[], k: number) => [...xs.slice(k % xs.length), ...xs.slice(0, k % xs.length)];
  const pics = (kidsTopic?.stickers ?? []).flatMap((s) => (s.picture ? [{ slug: s.slug, title: s.title, picture: s.picture, videoUrl: s.videoUrl }] : [])).slice(0, 3);
  const kidRounds: KidRound[] = pics.length === 3 ? pics.map((answer, i) => ({ answer, options: rotate(pics, i + 1) })) : [];
  const lesson = firstLesson ? await getLesson(device, firstLesson.slug) : null;
  const three = lesson?.signs.slice(0, 3) ?? [];
  const adultRounds: AdultRound[] = three.length === 3
    ? three.map((sg, i) => ({ slug: sg.slug, title: sg.title, meaning: sg.meaning, videoUrl: sg.videoUrl, options: rotate(three.map((x) => x.title), i + 2) }))
    : [];
  // Продолжение (ТЗ, п. 5): последнее начатое, а если начатого нет, но уроки уже проходили, — следующий урок.
  const resume = last
    ? { title: last.title, where: `${DIRECTION_TITLES[last.direction]} · ${last.topic_title}`, href: last.direction === "kids" ? `/kids/${last.topic_slug}/${last.slug}` : `/learn/${last.slug}` }
    : next && course.some((l) => l.completed)
      ? { title: next.title, where: `Взрослым · урок ${next.position}`, href: `/learn/${next.slug}` }
      : null;

  return (
    <div className="grid gap-16 pt-4 md:gap-20">
      {/* «Давай попробуем» (заказчик 2026-11-20, вместо «Привет»): плашки-превью «Для детей» и «Для взрослых»; по «Попробовать» —
          окно с мини-упражнением: знакомство с тремя жестами, затем проверка (components/trial-lesson.tsx).
          Кто уже учился, видит над ним «Продолжить» (ТЗ, п. 5: продолжение — главное действие).
          Отступы: строки 12 < заголовок → строка 12 < внутри панели 24–32 < поле панели 44 < между панелями 32 < заголовок → панели 40. */}
      <section aria-labelledby="trial" className="grid gap-10">
        {resume && (
          <p className="m-0 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-[24px] bg-surface py-4 pr-4 pl-6 shadow-[0_18px_36px_-28px_rgba(29,28,26,0.45)]">
            <span className="text-ink-2">Вы остановились: <b className="font-semibold text-ink">{resume.title}</b> · {resume.where}</span>
            <ButtonLink href={resume.href}>Продолжить <Arrow /></ButtonLink>
          </p>
        )}
        <div className="grid gap-3">
          <h1 id="trial" className="m-0 font-display text-[clamp(56px,8vw,120px)] leading-[0.9] font-semibold tracking-[-0.03em]"><PlushText text="Давай попробуем" /></h1>
          <p className="m-0 text-[clamp(17px,1.5vw,20px)] text-ink-2">Три жеста прямо здесь: сначала смотрим, что они значат, потом пробуем узнать. Без регистрации.</p>
        </div>
        <TrialPreviews
          kids={kidsTopic && kidsGame && kidRounds.length > 0 ? { topic: { slug: kidsTopic.slug, title: kidsTopic.title }, game: { slug: kidsGame.slug, title: kidsGame.title }, rounds: kidRounds } : null}
          adults={firstLesson && adultRounds.length > 0 ? { lesson: { slug: firstLesson.slug, title: firstLesson.title, signCount: firstLesson.signCount }, rounds: adultRounds } : null}
        />
      </section>

      {/* Три блока по возрасту: глянцевые плашки с пушистыми числами, у взрослого — надутые глянцевые буквы. */}
      <section aria-labelledby="blocks" className="grid gap-10">
        <h2 id="blocks" className="m-0 font-display text-[28px] font-semibold tracking-[-0.02em]">Курсы по возрасту</h2>
        <ul className="m-0 grid list-none gap-8 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {BLOCKS.map((b) => (
            <li key={b.age} className="@container">
              <BlockCard tone={b.tone} title={b.title} plush={b.plush} signs={b.signs}
                action={<AgeLink href="/kids" age={b.age} aria-label={`Открыть курс ${b.title}`} className={open}>Открыть <Arrow /></AgeLink>} />
            </li>
          ))}
          <li className="@container">
            {/* Взрослая карточка в одном тоне, как детские (заказчик 2026-11-19: «гармония оттенков»): сиреневая плашка,
                глубокий фиолетовый пушистый номер, текст и кнопка — тёмно-сиреневые. */}
            <BlockCard tone="c" adult title="Для взрослых" plush={6} signs={375}
              action={<Link href="/adults" aria-label="Открыть курс для взрослых" className={open}>Открыть <Arrow /></Link>} />
          </li>
        </ul>
      </section>

      {/* Отдельные темы: подписка без срока; у каждой — детский (игры) и взрослый (жест и пояснение) вариант. */}
      <section aria-labelledby="topics" className="grid gap-10">
        <h2 id="topics" className="m-0 font-display text-[28px] font-semibold tracking-[-0.02em]">Темы отдельно</h2>
        <ul className="m-0 grid list-none gap-8 p-0 md:grid-cols-3">
          {TOPICS.map((t) => <li key={t.title} className="@container"><TopicCard t={t} /></li>)}
        </ul>
      </section>

      <div className="grid gap-14 md:gap-20 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:gap-x-20">
        <section aria-labelledby="review" className="grid content-start gap-5">
          <h2 id="review" className="m-0 font-display text-[28px] font-semibold tracking-[-0.02em]">Повторение</h2>
          {dueCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line p-4">
              <span className="font-display text-[32px] font-semibold tracking-[-0.02em] tabular-nums">{dueCount} {plural(dueCount, ["жест", "жеста", "жестов"])}</span>
              <ButtonLink href="/review" variant="ghost">Повторить</ButtonLink>
            </div>
          ) : (
            <p className="m-0 max-w-[44ch] text-ink-2">На сегодня всё.</p>
          )}
        </section>

        <section aria-labelledby="find" className="grid content-start gap-5">
          <h2 id="find" className="m-0 font-display text-[28px] font-semibold tracking-[-0.02em]">Словарь</h2>
          <form action="/dictionary" role="search" className="flex gap-2.5">
            <label htmlFor="q" className="sr-only">Найти жест</label>
            <input id="q" name="q" type="search" placeholder="Найти жест" autoComplete="off"
              className="min-h-14 w-0 min-w-0 flex-1 rounded-full border-[1.5px] border-line bg-surface px-6 text-[17px] outline-none placeholder:text-muted focus:border-ink" />
            <button type="submit" className="inline-flex min-h-14 items-center gap-2 rounded-full bg-ink px-6 font-semibold text-paper hover:bg-accent">
              <Icon name="book" /> <span className="max-sm:sr-only">Найти</span>
            </button>
          </form>
          <nav aria-label="Категории" className="flex flex-wrap gap-2">
            {categories.filter((c) => c.slug !== "alfavit").map((c) => (
              <Link key={c.slug} href={`/adults/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-[15px] transition-colors hover:border-ink">
                {c.title}
              </Link>
            ))}
          </nav>
        </section>
      </div>
    </div>
  );
}
