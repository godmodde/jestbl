"use client";
/* eslint-disable @next/next/no-img-element -- наклейки: готовые PNG 256 px */

import Link from "next/link";
import { useRef, useState } from "react";

import { FriendBear } from "@/components/friend";
import { AgeLink } from "@/components/kids-age";
import { PlushText } from "@/components/plush";
import { Arrow, Icon } from "@/components/ui";
import { send } from "@/lib/client-api";
import { plural } from "@/lib/plural";

// «Давай попробуем» на «Учиться» (заказчик 2026-11-20): две плашки-превью «Для детей» и «Для взрослых» постоянного размера;
// по «Попробовать» мини-упражнение открывается окном поверх страницы (плашки не растягиваются).
// Ход как у урока платформы: сначала знакомство — новичок не может знать значение жеста, поэтому видео и рядом ответ
// (детям наклейка и слово, взрослым слово и пояснение); потом проверка — те же жесты в другом порядке, выбрать из этих трёх.
// Ошибка без штрафа: карточка качается, взрослым ролик повторяется медленнее. Кнопки плашки внизу — всегда: в игру или урок целиком.

export type TrialPic = { slug: string; title: string; picture: string; videoUrl: string | null };
export type KidRound = { answer: TrialPic; options: TrialPic[] };
export type AdultRound = { slug: string; title: string; meaning: string; videoUrl: string | null; options: string[] };

const PAUSE = 900;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function nudge(el: Element | null) {
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.animate([{ translate: "0" }, { translate: "-6px", offset: .3 }, { translate: "4px", offset: .65 }, { translate: "0" }], { duration: 450, easing: "cubic-bezier(.2, .7, .2, 1)" });
}

/** Ход: n шагов знакомства, затем n шагов проверки — те же жесты, сдвинутые на один (не подряд за знакомством). */
function useTrial(n: number) {
  const [step, setStep] = useState(0);
  const learning = step < n;
  const done = step >= n * 2;
  const index = learning ? step : (step - n + 1) % n;
  return { step, n, total: n * 2, learning, done, index, next: () => setStep((s) => s + 1) };
}

type IconName = "play" | "cards" | "star" | "star-fill";

/** Три кружка на линии — этапы упражнения: пройденный с галочкой, текущий тоном плашки и со счётом «1 из 3». */
function Phases({ t, labels }: { t: ReturnType<typeof useTrial>; labels: [string, IconName][] }) {
  const phase = t.done ? 2 : t.learning ? 0 : 1;
  const count = phase === 0 ? t.step + 1 : t.step - t.n + 1;
  return (
    <ol aria-label={`Шаг ${Math.min(t.step + 1, t.total)} из ${t.total}`} className="relative m-0 grid list-none grid-cols-3 p-0">
      <span aria-hidden="true" className="absolute inset-x-[16%] top-6 h-0.5 rounded-full bg-[color-mix(in_oklab,var(--tone-ink)_22%,transparent)]" />
      {labels.map(([title, icon], i) => (
        <li key={title} aria-current={i === phase ? "step" : undefined} className="relative grid justify-items-center gap-2 text-center">
          <span className={`grid size-12 place-content-center rounded-full transition-colors duration-300 ${i === phase ? "bg-[var(--tone-ink)] text-white shadow-[0_10px_20px_-12px_rgba(29,28,26,0.6)]" : "bg-[var(--well)] shadow-[0_10px_20px_-14px_rgba(29,28,26,0.5)]"}`}>
            <Icon name={i < phase ? "check" : icon} size={20} />
          </span>
          <span className={`grid text-[15px] leading-tight font-semibold ${i === phase ? "" : "opacity-70"}`}>
            {title}
            {/* Счёт — отдельной строкой: подпись этапа не переносится на узкой плашке. */}
            <span className="min-h-5 text-[13px] font-medium tabular-nums opacity-80">{i === phase && phase < 2 ? `${count} из ${t.n}` : ""}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Кадр жеста: портрет 5:6, вшитый титр демо-ролика за краем (.signer). */
function SignFrame({ src, label, videoRef, slow }: { src: string | null; label: string; videoRef?: React.Ref<HTMLVideoElement>; slow?: boolean }) {
  return (
    <div className="relative aspect-[5/6] w-full overflow-hidden rounded-[20px] bg-frame shadow-[0_14px_28px_-20px_rgba(29,28,26,0.55)]">
      {src
        ? <video ref={videoRef} key={src} src={src} autoPlay muted loop playsInline aria-label={label} className="absolute inset-0 h-full w-full signer" />
        : <p className="absolute inset-0 m-0 grid place-content-center p-4 text-center text-sm text-ink-2">Видео появится после съёмки</p>}
      {slow && <span className="absolute top-2.5 left-2.5 rounded-full bg-surface/90 px-2.5 py-1 text-[13px] font-semibold text-ink tabular-nums">0,5×</span>}
    </div>
  );
}

/** Закрыть окно с упражнением. */
function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Закрыть" className="press grid size-12 shrink-0 place-content-center rounded-full bg-[var(--well)] text-[var(--tone-ink)] transition-[filter] hover:brightness-95">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
    </button>
  );
}

const panel = "trial-panel relative grid content-start gap-7 overflow-hidden rounded-[32px] p-[clamp(20px,3.2vw,44px)]";
const head = "m-0 font-display text-[clamp(36px,3.6vw,52px)] leading-none font-semibold tracking-[-0.02em]";
const cta = "press group inline-flex min-h-13 items-center gap-2.5 rounded-full bg-[var(--tone-ink)] px-5 text-[17px] font-semibold text-white transition-[filter] hover:brightness-110 sm:px-6";
const body = "grid items-start gap-5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]";
const frameBox = "mx-auto w-full max-w-[220px] sm:max-w-none";
const option = (on: boolean, right: boolean) => `press relative border-[2.5px] bg-[var(--well)] transition-colors
  ${on ? (right ? "border-[var(--tone-ink)] bg-[var(--well-on)]" : "border-transparent opacity-55") : "border-transparent hover:border-[color-mix(in_oklab,var(--tone-ink)_30%,transparent)]"}`;

type KidsProps = { topic: { slug: string; title: string }; game: { slug: string; title: string }; rounds: KidRound[]; onClose?: () => void };
type AdultProps = { lesson: { slug: string; title: string; signCount: number }; rounds: AdultRound[]; onClose?: () => void };

export function KidsTrial({ topic, game, rounds, onClose }: KidsProps) {
  const t = useTrial(rounds.length);
  const [picked, setPicked] = useState<string | null>(null);
  const [missed, setMissed] = useState(false);
  const [firstTry, setFirstTry] = useState(0);
  const [cheer, setCheer] = useState(0);
  const r = rounds[t.index];
  const right = picked === r.answer.slug;

  async function pick(slug: string, el: HTMLElement) {
    if (right) return;
    setPicked(slug);
    if (slug !== r.answer.slug) { setMissed(true); nudge(el); return; }
    if (!missed) setFirstTry((n) => n + 1);
    setCheer((n) => n + 1);
    await wait(PAUSE);
    t.next(); setPicked(null); setMissed(false);
  }

  return (
    <article aria-labelledby="trial-kids" data-tone="a" className={`${panel} kid-font`}>
      {/* Шапка плашки: заголовок и игра слева, мишка-друг с наклейками темы справа — он радуется каждому верному ответу. */}
      <div className="flex items-start justify-between gap-4">
        <div className="grid gap-2.5">
          <h2 id="trial-kids" className={head}>Детям</h2>
          <p className="m-0 max-w-[24ch] text-[17px] leading-snug font-medium opacity-85">Игра «{game.title}» из темы «{topic.title}»</p>
        </div>
        <div className="flex shrink-0 items-start gap-3">
          <div aria-hidden="true" className="relative mr-3 w-[clamp(84px,18vw,120px)]">
            <FriendBear key={cheer} className={`sticker w-full ${cheer ? "anim-pop" : ""}`} />
            {rounds.slice(0, 2).map((x, i) => (
              <img key={x.answer.slug} src={`/pictures/${x.answer.picture}`} alt="" width={64} height={64}
                className={`sticker absolute w-[36%] ${i ? "-right-[10%] bottom-[2%] rotate-12" : "-left-[16%] top-[4%] -rotate-12"}`} />
            ))}
          </div>
          {onClose && <CloseButton onClick={onClose} />}
        </div>
      </div>

      <Phases t={t} labels={[["Смотрим", "play"], ["Играем", "cards"], ["Наклейка", "star-fill"]]} />

      {t.done ? (
        <div className="grid gap-4">
          {/* Итог: наклейки урока вклеиваются по одной. */}
          <ul aria-label="Выученные жесты" className="m-0 flex list-none items-end gap-3 p-0">
            {rounds.map((x, i) => (
              <li key={x.answer.slug}><img src={`/pictures/${x.answer.picture}`} alt={x.answer.title} width={80} height={80}
                className={`sticker sticker-land size-16 sm:size-20 ${i % 2 ? "rotate-6" : "-rotate-6"}`} style={{ animationDelay: `${i * 120}ms` }} /></li>
            ))}
          </ul>
          <p className="m-0 font-display text-[clamp(26px,2.4vw,32px)] leading-tight font-semibold">{firstTry === rounds.length ? "Все с первого раза!" : `Получилось! С первого раза — ${firstTry} из ${rounds.length}`}</p>
          <p className="m-0 text-[17px] leading-snug opacity-85">Теперь ты знаешь {rounds.length} {plural(rounds.length, ["жест", "жеста", "жестов"])}. Дальше — вся игра и наклейки в альбом.</p>
        </div>
      ) : t.learning ? (
        // Знакомство: жест и его картинка рядом — ребёнок видит, что значит движение, ещё до вопроса.
        <div key={`learn-${t.step}`} className={body}>
          <div className={frameBox}><SignFrame src={r.answer.videoUrl} label={`Жест «${r.answer.title}»`} /></div>
          <div className="grid content-start justify-items-start gap-4">
            <img src={`/pictures/${r.answer.picture}`} alt="" width={128} height={128} className="sticker sticker-land size-24 -rotate-3" />
            <p className="m-0 font-display text-[clamp(28px,2.6vw,36px)] leading-none font-semibold">Это — {r.answer.title.toLowerCase()}</p>
            <p className="m-0 text-[15px] font-medium opacity-85">Посмотри, как двигаются руки.</p>
            <button type="button" onClick={t.next} className={cta}>Дальше <Arrow /></button>
          </div>
        </div>
      ) : (
        <div key={`quiz-${t.step}`} className={body}>
          <div className={frameBox}><SignFrame src={r.answer.videoUrl} label="Жест — какая это картинка?" /></div>
          <div className="grid content-start gap-3">
            <p className="m-0 text-[17px] leading-snug font-semibold">Что показали?</p>
            <div role="group" aria-label="Что показали?" className="grid grid-cols-3 gap-2.5 sm:grid-cols-1">
              {r.options.map((o) => {
                const on = picked === o.slug;
                return (
                  <button key={o.slug} type="button" aria-label={o.title} disabled={right} onClick={(e) => void pick(o.slug, e.currentTarget)}
                    className={`${option(on, right)} grid min-h-20 place-items-center gap-1 rounded-[20px] p-2 sm:grid-cols-[auto_minmax(0,1fr)] sm:justify-items-start sm:gap-3 sm:px-3`}>
                    <img src={`/pictures/${o.picture}`} alt="" width={64} height={64} className={`sticker size-12 sm:size-14 ${on && right ? "anim-bump" : ""}`} />
                    <span className="text-[15px] font-semibold max-sm:sr-only">{o.title}</span>
                    {on && right && <span className="absolute top-1.5 right-1.5 grid size-7 place-content-center rounded-full bg-[var(--tone-ink)] text-white anim-pop"><Icon name="check" size={16} /></span>}
                  </button>
                );
              })}
            </div>
            <p aria-live="polite" className="m-0 min-h-6 text-[15px] font-medium opacity-85">
              {right ? `Да, это «${r.answer.title}»!` : missed ? "Посмотри ещё раз на руки" : "Нажми на картинку"}
            </p>
          </div>
        </div>
      )}

      {/* Вся игра — в любой момент, с возрастом: детский мир не переспросит. */}
      <div className="flex flex-wrap items-center gap-2.5">
        {(["small", "big"] as const).map((age) => (
          <AgeLink key={age} href={`/kids/${topic.slug}/${game.slug}`} age={age} aria-label={`Вся игра: детям ${age === "small" ? "3–5" : "6–12"} лет`} className={cta}>
            {age === "small" ? "3–5 лет" : "6–12 лет"} <Arrow />
          </AgeLink>
        ))}
      </div>
    </article>
  );
}

export function AdultTrial({ lesson, rounds, onClose }: AdultProps) {
  const t = useTrial(rounds.length);
  const [picked, setPicked] = useState<string | null>(null);
  const [missed, setMissed] = useState(false);
  const [learned, setLearned] = useState<string[]>([]);
  const video = useRef<HTMLVideoElement>(null);
  const r = rounds[t.index];
  const right = picked === r.title;

  async function pick(word: string, el: HTMLElement) {
    if (right) return;
    setPicked(word);
    if (word !== r.title) {
      setMissed(true); nudge(el);
      // Ошибка — жест ещё раз, медленнее: ответ в движении, а не в слове.
      const v = video.current;
      if (v) { v.playbackRate = 0.5; v.currentTime = 0; void v.play().catch(() => {}); }
      return;
    }
    if (!missed) { setLearned((l) => [...l, r.slug]); void send(`/signs/${r.slug}/review`, "POST", { grade: "good" }); }
    await wait(PAUSE);
    t.next(); setPicked(null); setMissed(false);
  }

  return (
    <article aria-labelledby="trial-adults" data-tone="c" className={panel}>
      <div className="flex items-start justify-between gap-4">
        <div className="grid gap-2.5">
          <h2 id="trial-adults" className={head}>Взрослым</h2>
          <p className="m-0 max-w-[38ch] text-[17px] leading-snug opacity-85">
            Урок «{lesson.title}»: {lesson.signCount} {plural(lesson.signCount, ["жест", "жеста", "жестов"])} — от видео до самостоятельного ответа.
          </p>
        </div>
        {onClose && <CloseButton onClick={onClose} />}
      </div>

      <Phases t={t} labels={[["Смотрим", "play"], ["Пробуем", "cards"], ["Готово", "star"]]} />

      {t.done ? (
        <div className="grid gap-4">
          {/* Итог: жесты — фишками; угаданные с первого раза уже в повторении. */}
          <ul aria-label="Жесты пробного урока" className="m-0 flex list-none flex-wrap gap-2 p-0">
            {rounds.map((x) => (
              <li key={x.slug} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--well)] pr-4 pl-2 font-semibold">
                <span className={`grid size-7 place-content-center rounded-full ${learned.includes(x.slug) ? "bg-[var(--tone-ink)] text-white" : "bg-[color-mix(in_oklab,var(--tone-ink)_16%,transparent)]"}`}><Icon name="check" size={16} /></span>
                {x.title}
              </li>
            ))}
          </ul>
          <p className="m-0 font-display text-[clamp(26px,2.4vw,32px)] leading-tight font-semibold">
            {learned.length ? `${learned.length} ${plural(learned.length, ["жест", "жеста", "жестов"])} с первого раза — уже в повторении` : "Жесты знакомы — закрепим в уроке"}
          </p>
          <p className="m-0 max-w-[40ch] text-[17px] leading-snug opacity-85">Дальше — урок целиком: разбор каждого жеста и задания.</p>
        </div>
      ) : t.learning ? (
        // Знакомство: жест и его значение рядом — до вопроса человек видит, что означает движение.
        <div key={`learn-${t.step}`} className={body}>
          <div className={frameBox}><SignFrame src={r.videoUrl} label={`Жест «${r.title}»`} /></div>
          <div className="grid content-start justify-items-start gap-3">
            <p className="m-0 font-display text-[clamp(30px,2.8vw,40px)] leading-none font-semibold tracking-[-0.02em]">{r.title}</p>
            {r.meaning && <p className="m-0 line-clamp-3 max-w-[34ch] text-[17px] leading-snug opacity-85">{r.meaning}</p>}
            <p className="m-0 text-[15px] opacity-70">Запомните движение рук и выражение лица.</p>
            <button type="button" onClick={t.next} className={`${cta} mt-2`}>Дальше <Arrow /></button>
          </div>
        </div>
      ) : (
        <div key={`quiz-${t.step}`} className={body}>
          <div className={frameBox}><SignFrame src={r.videoUrl} label="Жест — что он означает?" videoRef={video} slow={missed} /></div>
          <div className="grid content-start gap-3">
            <p className="m-0 text-[17px] leading-snug font-semibold">Что означает жест?</p>
            <div role="group" aria-label="Что означает жест?" className="grid gap-2.5">
              {r.options.map((w) => {
                const on = picked === w;
                return (
                  <button key={w} type="button" disabled={right} onClick={(e) => void pick(w, e.currentTarget)}
                    className={`${option(on, right)} flex min-h-14 items-center justify-between gap-3 rounded-[18px] px-4 text-left text-[17px] font-semibold`}>
                    {w}
                    {on && right && <span className="grid size-7 flex-none place-content-center rounded-full bg-[var(--tone-ink)] text-white anim-pop"><Icon name="check" size={16} /></span>}
                  </button>
                );
              })}
            </div>
            <p aria-live="polite" className="m-0 min-h-6 text-[15px] opacity-85">
              {right ? "Верно." : missed ? "Не то — посмотрите медленнее." : "Вы видели этот жест минуту назад."}
            </p>
          </div>
        </div>
      )}

      {/* Урок целиком — в любой момент. */}
      <Link href={`/learn/${lesson.slug}`} className={`${cta} justify-self-start`}>{t.done ? "Продолжить урок" : "Начать урок"} <Arrow /></Link>
    </article>
  );
}

// ——— Превью ———

const preview = "trial-panel relative grid content-between gap-7 overflow-hidden rounded-[32px] p-[clamp(24px,3.2vw,40px)] transition-transform duration-300 ease-[cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 has-[button:focus-visible]:outline-4 has-[button:focus-visible]:outline-offset-4 has-[button:focus-visible]:outline-[var(--tone-ink)]";
const plushHead = "m-0 font-display text-[clamp(40px,4.2vw,60px)] leading-none font-semibold tracking-[-0.02em]";
const chip = "rounded-full bg-white/75 px-3 py-1 text-[14px] leading-tight font-semibold";
// Кнопка растянута на всю плашку (after:inset-0): нажать можно в любом месте, а в разметке это одна кнопка.
const tryBtn = `${cta} justify-self-start after:absolute after:inset-0 after:rounded-[32px]`;

/** Две плашки-превью и окно с упражнением. Окно — нативный dialog: фокус внутри, Esc и клик мимо закрывают. */
/** «Для взрослых» — надутыми глянцевыми буквами, как плашки взрослых. */
export function TrialPreviews({ kids, adults }: { kids: Omit<KidsProps, "onClose"> | null; adults: Omit<AdultProps, "onClose"> | null }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [which, setWhich] = useState<"kids" | "adults" | null>(null);
  const [run, setRun] = useState(0); // каждое открытие — упражнение с начала
  const open = (w: "kids" | "adults") => { setWhich(w); setRun((n) => n + 1); dialog.current?.showModal(); };
  const close = () => dialog.current?.close();

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-2">
        {kids && (
          <article aria-labelledby="try-kids" data-tone="a" className={`${preview} kid-font`}>
            <div className="grid gap-3 max-sm:pr-28">
              <div className="grid justify-items-start gap-2.5">
                {/* Пушистыми буквами (заказчик 2026-11-20), глубоким тоном своей плашки — как числа в карточках курсов. */}
                <h2 id="try-kids" className={plushHead}><PlushText text="Для детей" tone={4} /></h2>
                <span className={chip}>3–12 лет</span>
              </div>
              <p className="m-0 max-w-[30ch] text-[17px] leading-snug font-medium opacity-85">Три жеста из темы «{kids.topic.title}»: смотрим и играем. В конце — наклейки.</p>
            </div>
            {/* Что внутри: мишка-друг и три наклейки, которые ребёнок соберёт. На телефоне — справа сверху, дальше — в правом нижнем углу. */}
            <div aria-hidden="true" className="pointer-events-none absolute top-7 right-9 w-20 sm:top-auto sm:right-[9%] sm:bottom-[12%] sm:w-[clamp(140px,28%,200px)]">
              <FriendBear className="sticker w-full" />
              {kids.rounds.map((x, i) => (
                <img key={x.answer.slug} src={`/pictures/${x.answer.picture}`} alt="" width={64} height={64}
                  className={`sticker absolute w-[38%] ${["-left-[26%] top-[4%] -rotate-12", "-right-[22%] top-[34%] rotate-12", "left-[28%] -bottom-[16%] -rotate-3"][i]}`} />
              ))}
            </div>
            <button type="button" onClick={() => open("kids")} aria-label="Попробовать: для детей 3–12 лет" className={tryBtn}>Попробовать <Arrow /></button>
          </article>
        )}
        {adults && (
          <article aria-labelledby="try-adults" data-tone="c" className={preview}>
            <div className="grid gap-3">
              <div className="grid justify-items-start gap-2.5">
                <h2 id="try-adults" className={plushHead}><span className="puffy puffy-lg" style={{ "--tile": "var(--plush-c)", "--tile-ink": "var(--ink-c)" } as React.CSSProperties}>Для взрослых</span></h2>
                <span className={chip}>с нуля</span>
              </div>
              <p className="m-0 max-w-[36ch] text-[17px] leading-snug opacity-85">Три жеста из урока «{adults.lesson.title}»: смотрим, что они значат, и пробуем узнать.</p>
            </div>
            {/* Ход упражнения — те же три этапа, что покажет окно. */}
            <ol aria-label="Как проходит" className="relative m-0 grid list-none grid-cols-3 p-0">
              <span aria-hidden="true" className="absolute inset-x-[16%] top-6 h-0.5 rounded-full bg-[color-mix(in_oklab,var(--tone-ink)_22%,transparent)]" />
              {([["play", "Смотрим"], ["cards", "Пробуем"], ["star", "Готово"]] as const).map(([icon, title]) => (
                <li key={title} className="relative grid justify-items-center gap-2 text-center">
                  <span className="grid size-12 place-content-center rounded-full bg-white/75 shadow-[0_10px_20px_-14px_rgba(29,28,26,0.5)]"><Icon name={icon} size={20} /></span>
                  <span className="text-[15px] font-semibold">{title}</span>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => open("adults")} aria-label="Попробовать: для взрослых, с нуля" className={tryBtn}>Попробовать <Arrow /></button>
          </article>
        )}
      </div>

      <dialog ref={dialog} onClose={() => setWhich(null)} onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        aria-labelledby={which === "kids" ? "trial-kids" : "trial-adults"}
        className="trial-dialog m-auto max-h-[calc(100svh-24px)] w-[min(760px,calc(100vw-16px))] overflow-y-auto overscroll-contain rounded-[32px] border-0 bg-transparent p-0 backdrop:bg-[rgb(245_243_250/0.6)] backdrop:backdrop-blur-[8px]">
        {which === "kids" && kids && <KidsTrial key={run} {...kids} onClose={close} />}
        {which === "adults" && adults && <AdultTrial key={run} {...adults} onClose={close} />}
      </dialog>
    </>
  );
}
