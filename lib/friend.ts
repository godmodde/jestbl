// Мишка-друг и его вещи (договор, п. 2 и 3: персонаж, инвентарь, настройка в кабинете; решения заказчика 2026-11-20).
// Персонаж один — мишка из игр. Вещь открывается навсегда, когда в копилке набралось её число звёзд: ничего не тратится,
// звёзды дают только экзамены (за учёбу, а не за клики). Надетое хранится в cookie устройства, как возраст.
// Картинки — свои векторные, design/pictures/src → public/kids/items/; места — в процентах картинки мишки (квадрат).

export const FRIEND_COOKIE = "vidno_friend";

export type Slot = "head" | "ear" | "eyes" | "neck" | "paw";
export type Item = {
  id: string; title: string; slot: Slot; stars: number;
  /** Центр и ширина в процентах картинки мишки, поворот в градусах; flip — зеркально. */
  x: number; y: number; w: number; r?: number; flip?: boolean;
};

export const ITEMS: Item[] = [
  { id: "bow", title: "Бантик", slot: "ear", stars: 0, x: 67, y: 16, w: 26, r: 15 },
  { id: "cap", title: "Кепка", slot: "head", stars: 3, x: 52, y: 7, w: 56, r: 8 },
  { id: "glasses", title: "Очки", slot: "eyes", stars: 6, x: 50, y: 26, w: 40 },
  { id: "scarf", title: "Шарф", slot: "neck", stars: 10, x: 50, y: 59, w: 42 },
  { id: "balloon", title: "Шарик", slot: "paw", stars: 15, x: 88, y: 44, w: 52 },
  { id: "sunglasses", title: "Тёмные очки", slot: "eyes", stars: 20, x: 50, y: 26, w: 40 },
  { id: "tophat", title: "Цилиндр", slot: "head", stars: 30, x: 50, y: 3, w: 42, r: 6 },
  { id: "wand", title: "Волшебная палочка", slot: "paw", stars: 40, x: 12, y: 53, w: 46, flip: true },
  { id: "crown", title: "Корона", slot: "head", stars: 50, x: 50, y: 5, w: 42 },
];

const byId = new Map(ITEMS.map((i) => [i.id, i]));
export const itemById = (id: string) => byId.get(id);

/** Открытые при этой копилке. */
export const unlocked = (bank: number) => ITEMS.filter((i) => i.stars <= bank);

/** Открывшиеся при переходе копилки от before к after — для итога экзамена. */
export const newlyUnlocked = (before: number, after: number) => ITEMS.filter((i) => i.stars > before && i.stars <= after);

/** Следующая закрытая вещь — чтобы показать, к чему копить. */
export const nextItem = (bank: number) => ITEMS.find((i) => i.stars > bank) ?? null;

/** Надетое из cookie: только открытые вещи, по одной на место (последняя побеждает). */
export function parseWear(raw: string | undefined, bank: number): string[] {
  const bySlot = new Map<Slot, string>();
  for (const id of (raw ?? "").split(".")) {
    const item = byId.get(id);
    if (item && item.stars <= bank) bySlot.set(item.slot, id);
  }
  return [...bySlot.values()];
}

/** Надеть или снять: вещь того же места заменяется. */
export function toggleWear(wear: string[], id: string): string[] {
  const item = byId.get(id);
  if (!item) return wear;
  if (wear.includes(id)) return wear.filter((w) => w !== id);
  return [...wear.filter((w) => byId.get(w)?.slot !== item.slot), id];
}

export const serializeWear = (wear: string[]) => wear.join(".");
