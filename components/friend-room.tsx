"use client";
/* eslint-disable @next/next/no-img-element -- готовые PNG 256 px */

import { useRouter } from "next/navigation";
import { useState } from "react";

import { FriendBear } from "@/components/friend";
import { Arrow, Icon } from "@/components/ui";
import { FRIEND_COOKIE, ITEMS, nextItem, serializeWear, toggleWear } from "@/lib/friend";
import { plural } from "@/lib/plural";

const TONES = ["a", "b", "c", "d"];
// Вне компонента: запись cookie — побочный эффект, как в kids-age.tsx.
function remember(wear: string[]) {
  document.cookie = `${FRIEND_COOKIE}=${serializeWear(wear)}; path=/; max-age=31536000; samesite=lax`;
}

const stars = (n: number) => `${n} ${plural(n, ["звезда", "звезды", "звёзд"])}`;

/** Мишка и шкаф с вещами. Открытую вещь — нажать: надеть, ещё раз — снять; вещь того же места меняется.
 *  Закрытая показывает, за сколько звёзд откроется. Надетое — в cookie устройства (шапка детского мира берёт оттуда же). */
export function FriendRoom({ bank, initial }: { bank: number; initial: string[] }) {
  const router = useRouter();
  const [wear, setWear] = useState(initial);
  const [changed, setChanged] = useState(0);
  const next = nextItem(bank);

  function toggle(id: string) {
    const w = toggleWear(wear, id);
    setWear(w);
    setChanged((n) => n + 1);
    remember(w);
    router.refresh(); // мишка в шапке
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16">
      {/* Сцена: мишка крупно, под ним — копилка и следующая вещь. Мишка подпрыгивает, когда вещь надели или сняли. */}
      <section aria-label="Мишка" className="hello-panel grid justify-items-center gap-8 rounded-[32px] px-6 pt-[clamp(40px,6vw,72px)] pb-8">
        <FriendBear key={changed} wear={wear} label="Мишка" className={`sticker w-[min(70%,340px)] ${changed ? "anim-pop" : ""}`} />
        {next ? (
          <p aria-label={`В копилке ${stars(bank)}. Следующая вещь — ${next.title.toLowerCase()}, ещё ${stars(next.stars - bank)}`}
            className="m-0 inline-flex items-center gap-3 rounded-full bg-surface/85 py-2 pr-5 pl-4 font-display text-xl font-semibold tabular-nums shadow-[0_12px_24px_-18px_rgba(29,28,26,0.5)]">
            <span className="inline-flex items-center gap-1.5"><span className="inline-flex text-star"><Icon name="star-fill" size={22} /></span>{bank}</span>
            <span className="text-ink-2"><Arrow /></span>
            <img src={`/kids/items/${next.id}.png`} alt="" width={40} height={40} className="size-10 opacity-60 grayscale" />
            <span className="text-ink-2">ещё {next.stars - bank}</span>
          </p>
        ) : (
          <p className="m-0 rounded-full bg-surface/85 px-5 py-2 font-display text-xl font-semibold">Все вещи открыты!</p>
        )}
      </section>

      <section aria-labelledby="wardrobe" className="grid gap-6">
        <h2 id="wardrobe" className="sr-only">Вещи мишки</h2>
        <ul className="m-0 grid list-none grid-cols-3 gap-x-[clamp(12px,2vw,24px)] gap-y-6 p-0">
          {ITEMS.map((it, i) => {
            const open = it.stars <= bank;
            const on = wear.includes(it.id);
            const tone = TONES[i % TONES.length];
            return (
              <li key={it.id} className="grid justify-items-center gap-2.5">
                <button type="button" onClick={() => toggle(it.id)} disabled={!open} aria-pressed={open ? on : undefined}
                  aria-label={open ? `${on ? "Снять" : "Надеть"}: ${it.title.toLowerCase()}` : `${it.title}: откроется за ${stars(it.stars)}`}
                  data-tone={tone} style={{ "--pad": `var(--plush-${tone})` } as React.CSSProperties}
                  className={`press plush-pad relative grid aspect-square w-full max-w-32 place-content-center rounded-full bg-accent-soft transition-[box-shadow,opacity]
                    ${on ? "ring-4 ring-accent ring-offset-4 ring-offset-paper" : ""} ${open ? "" : "opacity-55"}`}>
                  <img src={`/kids/items/${it.id}.png`} alt="" width={96} height={96} className={`size-[clamp(52px,7vw,80px)] ${open ? "" : "grayscale"}`} />
                  {on && <span aria-hidden="true" className="absolute -top-1 -right-1 grid size-8 place-content-center rounded-full bg-accent text-white"><Icon name="check" size={18} /></span>}
                  {!open && <span aria-hidden="true" className="absolute -top-1 -right-1 grid size-8 place-content-center rounded-full bg-surface text-ink-2 shadow-sm"><Icon name="lock" size={16} /></span>}
                </button>
                <span aria-hidden="true" className="inline-flex min-h-6 items-center gap-1 text-[15px] leading-tight font-semibold text-ink-2 tabular-nums">
                  {open ? it.title : <><span className="inline-flex text-star"><Icon name="star-fill" size={16} /></span>{it.stars}</>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
