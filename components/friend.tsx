/* eslint-disable @next/next/no-img-element -- готовые PNG 256 px, размер задаёт родитель */
import { itemById, type Item, type Slot } from "@/lib/friend";

// Слои: шарик и палочка — в лапе, шарф поверх туловища, очки на лице, бантик на ухе, шапка сверху.
const LAYER: Record<Slot, number> = { paw: 0, neck: 1, eyes: 2, ear: 3, head: 4 };

/** Мишка-друг в надетых вещах. Размер — классом (ширина), вещи могут выходить за квадрат (шапка, шарик).
 *  label — для чтения с экрана; без него картинка декоративная. */
export function FriendBear({ wear = [], label, className = "" }: { wear?: string[]; label?: string; className?: string }) {
  const items = wear.map(itemById).filter((i): i is Item => !!i).sort((a, b) => LAYER[a.slot] - LAYER[b.slot]);
  const said = label && (items.length ? `${label}: ${items.map((i) => i.title.toLowerCase()).join(", ")}` : label);
  return (
    <span role={said ? "img" : undefined} aria-label={said || undefined} aria-hidden={said ? undefined : true}
      className={`relative inline-block aspect-square shrink-0 ${className}`}>
      <img src="/kids/friend.png" alt="" width={256} height={256} className="absolute inset-0 size-full" />
      {items.map((it) => (
        <img key={it.id} src={`/kids/items/${it.id}.png`} alt="" width={256} height={256} className="absolute h-auto max-w-none"
          style={{ left: `${it.x - it.w / 2}%`, top: `${it.y - it.w / 2}%`, width: `${it.w}%`,
            transform: [it.r && `rotate(${it.r}deg)`, it.flip && "scaleX(-1)"].filter(Boolean).join(" ") || undefined }} />
      ))}
    </span>
  );
}
