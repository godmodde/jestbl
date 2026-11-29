import { NATURAL_ORDER } from "@/content/numbers-colors.mts";

/** Порядок жестов категории: по алфавиту, а у категорий с естественным порядком (цифры — от 1 до 10) — по нему. */
export function naturalOrder<T extends { slug: string }>(category: string | undefined, items: T[]): T[] {
  const order = category ? NATURAL_ORDER[category] : undefined;
  return order ? [...items].sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug)) : items;
}
