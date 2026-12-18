import Link from "next/link";
import type { ReactNode } from "react";

import { Stars, StationIcon } from "@/components/kids-album";
import { Icon } from "@/components/ui";

// Путь обучения (заказчик 2026-12-10: «уроки списком не нравятся — как в Duolingo: идти от темы к теме, от жеста к жесту»).
// Тема — плашка-заголовок, под ней шаги кругами по извилистой линии (на телефоне — вниз, на десктопе — волной поперёк плашки:
// страница не растягивается, заказчик 2-й правкой 2026-12-10); текущий шаг — с подсказкой «Начать» (у детей — мишка рядом),
// посередине темы — наклейки, в конце — экзамен со звёздами. Справа на десктопе — оглавление тем.

export type PathNode = { key: string; kind: string; title: string; href?: string; done: boolean; open: boolean };
export type PathUnit = {
  key: string; title: ReactNode; plainTitle: string; subtitle: string; tone: "a" | "b" | "c" | "d";
  words?: { href: string; label: string }; stars?: number; soon?: boolean; nodes: PathNode[];
  reward?: { href: string; got: number; total: number };
};

const SWING = [0, 1, 2, 1, 0, -1, -2, -1]; // смещение шага по горизонтали — путь петляет

function Node({ n, index, current, cta, mascot, label }: {
  n: PathNode; index: number; current: boolean; cta: string; mascot?: ReactNode; label: boolean;
}) {
  const x = SWING[index % SWING.length], goal = n.kind === "exam";
  const state = n.done ? "done" : n.open ? "open" : "locked";
  const said = n.done ? `Ещё раз: ${n.title}` : n.open ? `${cta}: ${n.title}` : `${n.title}: откроется позже`; // как у прежних плиток
  const face = n.done && !goal ? <Icon name="check" size={30} /> : n.open ? <StationIcon kind={n.kind} size={goal ? 38 : 32} /> : <Icon name="lock" size={26} />;
  return (
    <li className="lp-step" style={{ "--x": x } as React.CSSProperties} data-current={current || undefined}>
      {current && <span className="lp-bubble" aria-hidden="true">{cta}</span>}
      {n.open && n.href ? (
        <Link href={n.href} aria-label={said} aria-current={current ? "step" : undefined} className={`lp-node ${goal ? "lp-goal" : ""}`} data-state={state}>{face}</Link>
      ) : (
        <span role="img" aria-label={said} className={`lp-node ${goal ? "lp-goal" : ""}`} data-state={state}>{face}</span>
      )}
      {label && <span className="lp-label" aria-hidden="true" style={{ "--side": x > 0 ? -1 : 1 } as React.CSSProperties}>{n.title}</span>}
      {current && mascot && <span className="lp-mascot" aria-hidden="true" style={{ "--side": x > 0 ? -1 : 1 } as React.CSSProperties}>{mascot}</span>}
    </li>
  );
}

function Reward({ r, index }: { r: NonNullable<PathUnit["reward"]>; index: number }) {
  return (
    <li className="lp-step" style={{ "--x": SWING[index % SWING.length] } as React.CSSProperties}>
      <Link href={r.href} aria-label={`Наклейки темы: ${r.got} из ${r.total}`} className="lp-reward" data-full={r.got === r.total || undefined}>
        {/* Лист наклеек с загнутым уголком: собранные — цветные */}
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 3h14a2 2 0 0 1 2 2v9l-7 7H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" /><path d="M14 21v-5a2 2 0 0 1 2-2h5" /><circle cx="9" cy="9" r="2.2" />
        </svg>
        <span className="font-display font-semibold tabular-nums">{r.got}/{r.total}</span>
      </Link>
    </li>
  );
}

export function LearningPath({ units, cta = "Начать", mascot, labels = false, children }: {
  units: PathUnit[]; cta?: string; mascot?: ReactNode; labels?: boolean; children?: ReactNode;
}) {
  const current = units.flatMap((u) => u.nodes).find((n) => n.open && !n.done)?.key;
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
      {/* Правило внутреннего и внешнего: плашка → её шаги ближе (32 / на десктопе 16 + место под подсказку), чем тема → тема (64 / 56). */}
      <div className="grid min-w-0 gap-16 lg:gap-14">
        {units.map((u) => {
          // наклейки — посередине темы, после половины шагов
          const half = Math.ceil(u.nodes.length / 2);
          const steps: ReactNode[] = [];
          u.nodes.forEach((n, i) => {
            if (u.reward && i === half) steps.push(<Reward key="reward" r={u.reward} index={steps.length} />);
            steps.push(<Node key={n.key} n={n} index={steps.length} current={n.key === current} cta={cta} mascot={mascot} label={labels} />);
          });
          return (
            <section key={u.key} id={`tema-${u.key}`} aria-labelledby={`u-${u.key}`} data-tone={u.tone} data-current={u.nodes.some((n) => n.key === current) || undefined} className="lp-unit grid scroll-mt-24 gap-8 lg:gap-4">
              <header className="lp-banner">
                <div className="grid gap-1.5">
                  <h2 id={`u-${u.key}`} className="m-0 font-display text-[clamp(28px,3vw,40px)] leading-none font-semibold tracking-[-0.02em]">{u.title}</h2>
                  <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] font-medium opacity-85">
                    {u.soon ? "Готовится" : u.subtitle}{u.stars !== undefined && !u.soon && <Stars n={u.stars} size={16} />}
                  </p>
                </div>
                {u.words && !u.soon && (
                  <Link href={u.words.href} className="lp-words">
                    {/* раскрытая книга — слова темы (значок «book» в Icon — лупа поиска словаря) */}
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 6.5C10.3 5 7.8 4.5 4 4.5v13c3.8 0 6.3.5 8 2 1.7-1.5 4.2-2 8-2v-13c-3.8 0-6.3.5-8 2z" /><path d="M12 6.5v13" />
                    </svg>
                    {u.words.label}
                  </Link>
                )}
              </header>
              {!u.soon && <ol aria-label={`Шаги темы «${u.plainTitle}»`} className="lp-path">{steps}</ol>}
            </section>
          );
        })}
      </div>
      {/* Оглавление: путь длинный — перейти к теме */}
      <aside className="max-lg:hidden">
        <nav aria-label="Темы" className="sticky top-24 grid grid-cols-1 gap-4 rounded-[24px] bg-surface p-5 shadow-[0_24px_48px_-36px_rgba(60,50,120,0.35)]">
          {children}
          <ol className="m-0 grid list-none grid-cols-1 gap-1 p-0">
            {units.map((u) => {
              const done = u.nodes.filter((n) => n.done).length;
              return (
                <li key={u.key}>
                  <a href={`#tema-${u.key}`} className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 font-medium transition-colors hover:bg-track">
                    <span className="min-w-0 truncate">{u.plainTitle}</span>
                    <span className="shrink-0 text-sm text-muted tabular-nums">{u.soon ? "скоро" : `${done}/${u.nodes.length}`}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      </aside>
    </div>
  );
}
