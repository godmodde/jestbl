import type { Metadata } from "next";
import Link from "next/link";

import { LearningPath, type PathUnit } from "@/components/learning-path";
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
  const course: PathUnit[] = topics.map((t, i) => ({
    key: t.slug, plainTitle: t.title, tone: (["c", "a", "b", "d"] as const)[i % 4],
    title: <span className="puffy puffy-lg" style={{ "--tile-ink": "var(--lp-ink)", whiteSpace: "normal" } as React.CSSProperties}>{t.title}</span>,
    subtitle: `${t.lessons.length} ${plural(t.lessons.length, ["урок", "урока", "уроков"])} · ${t.lessons.reduce((n, l) => n + l.signCount, 0)} жестов`,
    soon: t.status === "soon" || !t.lessons.length,
    nodes: t.lessons.map((l) => ({ key: l.slug, kind: "lesson", title: l.title, href: `/learn/${l.slug}`, done: l.completed, open: t.status === "open" })),
  }));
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

      {/* Курс — путь по темам (заказчик 2026-12-10: «уроки списком не нравятся — как в Duolingo»): урок — шаг, рядом его название. */}
      <section aria-labelledby="course" className="grid gap-8">
        <h2 id="course" className="m-0 font-display text-[28px] font-semibold tracking-[-0.02em]">Курс</h2>
        <LearningPath units={course} labels>
          <p className="m-0 font-display text-lg font-semibold">Темы курса</p>
        </LearningPath>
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
