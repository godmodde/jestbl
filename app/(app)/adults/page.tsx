import type { Metadata } from "next";
import Link from "next/link";

import { Icon } from "@/components/ui";
import { getLearnHome } from "@/lib/data";
import { currentDevice } from "@/lib/device-server";
import { getLibrary, KIND_TITLES } from "@/lib/directions";
import { plural } from "@/lib/plural";

export const metadata: Metadata = { title: "Взрослым" };

// Разделы библиотеки (2026-11-19, «удобная сетка плашек с разделами»): сферы жизни сгруппированы по смыслу,
// у раздела свой тон — плашки читаются группой. Новая категория без раздела попадёт в «Другое».
const SECTIONS = [
  { title: "Общение", tone: "a", slugs: ["obshchenie", "otvety", "voprosy", "povsednevnoe"] },
  { title: "Люди и семья", tone: "b", slugs: ["lyudi", "semya"] },
  { title: "Время, числа, цвета", tone: "c", slugs: ["vremya", "cifry", "cveta"] },
  { title: "Дом и быт", tone: "d", slugs: ["dom", "eda", "zdorove"] },
  { title: "Город и природа", tone: "b", slugs: ["mesta", "gorod", "transport", "priroda", "zhivotnye"] },
  { title: "Работа и учёба", tone: "a", slugs: ["rabota", "ucheba"] },
];

type Category = { slug: string; title: string; total: number; learned: number };

function CategoryTile({ c, wide = false }: { c: Category; wide?: boolean }) {
  return (
    <Link href={`/adults/${c.slug}`}
      className={`grid h-full min-h-28 content-between gap-4 rounded-md border border-line bg-surface p-4 transition-colors hover:border-ink ${wide ? "sm:min-h-0" : ""}`}>
      <span className="puffy font-display text-lg leading-tight font-semibold tracking-[-0.015em] sm:text-xl">{c.title}</span>
      <span className="grid gap-2">
        <span className="h-1 overflow-hidden rounded-full bg-track"><span className="block h-full bg-accent" style={{ width: `${(c.learned / c.total) * 100}%` }} /></span>
        <span className="text-sm text-muted tabular-nums">{c.learned} из {c.total} изучено</span>
      </span>
    </Link>
  );
}

// Направление «Взрослым» (ТЗ, п. 5): курс по порядку и библиотека категорий — по сферам, по типу, по алфавиту.
export default async function AdultsPage() {
  const device = await currentDevice();
  const [{ topics }, { categories, kinds, all }] = await Promise.all([getLearnHome(device), getLibrary(device)]);
  const topic = topics.find((t) => t.status === "open") ?? topics[0];
  const later = topics.filter((t) => t.status === "soon");
  // Первая — «Все слова А–Я», дальше сферы жизни по разделам (сверка с заказчиком 2026-11-10): кому как удобнее учить.
  const spheres = categories.filter((c) => c.slug !== "alfavit");
  const grouped = SECTIONS.map((s) => ({ ...s, items: s.slugs.map((slug) => spheres.find((c) => c.slug === slug)).filter((c) => c !== undefined) }));
  const rest = spheres.filter((c) => !SECTIONS.some((s) => s.slugs.includes(c.slug)));
  if (rest.length) grouped.push({ title: "Другое", tone: "c", slugs: [], items: rest });

  return (
    <div className="grid gap-16 pt-4 md:gap-20">
      <header className="grid gap-3">
        <h1 className="m-0 font-display text-[clamp(36px,5vw,64px)] leading-none font-semibold tracking-[-0.035em]">Взрослым</h1>
        <p className="m-0 max-w-[48ch] text-[17px] text-ink-2">От первых жестов к фразам и разговору.</p>
      </header>

      <section aria-labelledby="course" className="grid gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="course" className="m-0 font-display text-[28px] font-semibold tracking-[-0.02em]">Курс «{topic.title}»</h2>
          {later.length > 0 && <p className="m-0 text-sm text-muted">Дальше готовятся: {later.map((t) => t.title).join(" · ")}</p>}
        </div>
        <ol className="tiles m-0 grid list-none gap-5 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {topic.lessons.map((l) => (
            <li key={l.slug}>
              <Link href={`/learn/${l.slug}`}
                className={`grid h-full content-start gap-3 rounded-md p-4 transition-colors ${l.completed ? "bg-accent-soft hover:bg-stage-deep" : "bg-surface hover:bg-track"}`}>
                <span className={`grid size-10 place-content-center rounded-full font-semibold tabular-nums ${l.completed ? "bg-accent text-white" : "border-[1.5px] border-line"}`}>
                  {l.completed ? <Icon name="check" /> : l.position}
                </span>
                <span className="grid gap-1">
                  <span className="puffy font-display text-xl font-semibold tracking-[-0.015em]">{l.title}</span>
                  <span className="text-sm text-ink-2">{l.completed ? "Пройден" : l.step > 0 ? `Шаг ${l.step + 1} из ${l.totalSteps}` : `${l.signCount} жестов`}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="library" className="grid gap-6">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="library" className="m-0 font-display text-[28px] font-semibold tracking-[-0.02em]">Библиотека</h2>
          <nav aria-label="Как искать" className="flex flex-wrap gap-1 text-[15px]">
            <Link href={`/adults/${all.slug}`} className="inline-flex min-h-11 items-center rounded-full px-4 font-medium hover:bg-track">А–Я</Link>
            <span aria-current="page" className="inline-flex min-h-11 items-center rounded-full bg-ink px-4 font-medium text-paper">По сферам</span>
            {kinds.slice(0, 3).map((k) => (
              <Link key={k.kind} href={`/dictionary?kind=${k.kind}`} className="inline-flex min-h-11 items-center rounded-full px-4 font-medium hover:bg-track">{KIND_TITLES[k.kind]}</Link>
            ))}
          </nav>
        </div>
        {/* «Все слова А–Я» — отдельной широкой плашкой над разделами: вход для тех, кто ищет по алфавиту. */}
        <ul className="tiles all-words m-0 mb-6 grid list-none p-0" data-tone="c"><li><CategoryTile c={all} wide /></li></ul>
        {/* Разделы: подпись слева (на телефоне — сверху), плашки справа ровной сеткой.
            Отступы по правилу внутреннего и внешнего: между плашками 16 < подпись → плашки 24/40 < между разделами 48 = «Все слова» → разделы. */}
        <div className="grid gap-12">
          {grouped.map((s) => (
            <section key={s.title} aria-labelledby={`sec-${s.tone}-${s.title}`} data-tone={s.tone}
              className="lib-section grid gap-6 lg:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] lg:gap-10">
              <header className="grid content-start gap-1 lg:sticky lg:top-24 lg:self-start">
                <h3 id={`sec-${s.tone}-${s.title}`} className="m-0 font-display text-xl leading-tight font-semibold tracking-[-0.015em]">{s.title}</h3>
                <p className="m-0 text-sm text-muted tabular-nums">
                  {s.items.length} {plural(s.items.length, ["категория", "категории", "категорий"])} · {s.items.reduce((n, c) => n + c.total, 0)} жестов
                </p>
              </header>
              {/* Ровные колонки: 2 → 3 → 5 (в самом большом разделе 5 сфер — без «сирот» в отдельной строке). */}
              <ul className="lib-grid tiles m-0 grid list-none grid-cols-2 gap-4 p-0 md:grid-cols-3 xl:grid-cols-5" data-tone={s.tone}>
                {s.items.map((c) => <li key={c.slug}><CategoryTile c={c} /></li>)}
              </ul>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
