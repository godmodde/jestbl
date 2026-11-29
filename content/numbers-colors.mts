// «Цифры» и «Цвета» (заказчик 2026-11-19, «Темы отдельно» на «Учиться»): взрослым — категории, детям — темы с играми.
// Видео — surdo.media (только локальный показ, как остальные). Значения — короткие словарные строки, требуют проверки носителем РЖЯ.
// Картинки для детских игр: цифры — пушистые цифры заказчика, цвета — пушистые помпоны нужного цвета (design/kids-pictures.mjs).
import type { SignInput } from "./content.mts";

export const numberColorCategories = [
  { slug: "cifry", title: "Цифры" },
  { slug: "cveta", title: "Цвета" },
];

const n = (slug: string, title: string, d: number, file: string): SignInput =>
  ({ slug, title, category: "cifry", kind: "other", video: `2023/07/${file}.mp4`, source: `/topics/schet-chislitelnye/${file}/`, meaning: `Число ${d}.`, picture: `cifra-${d}.webp` });
const c = (slug: string, title: string, file: string): SignInput =>
  ({ slug, title, category: "cveta", kind: "other", video: `2023/07/${file}.mp4`, source: `/topics/odezhda-obuv-golovnye-ubory/${file}/`, meaning: `${title} цвет.`, picture: `cvet-${slug}.webp` });

export const numberSigns: SignInput[] = [
  n("odin", "Один", 1, "1_odin"), n("dva", "Два", 2, "2_dva"), n("tri", "Три", 3, "3_tri"), n("chetyre", "Четыре", 4, "4_chetyre"),
  n("pyat", "Пять", 5, "5_pyat_"), n("shest", "Шесть", 6, "6_shest_"), n("sem", "Семь", 7, "7_sem_"), n("vosem", "Восемь", 8, "8_vosem_"),
  n("devyat", "Девять", 9, "9_devyat_"), n("desyat", "Десять", 10, "10_desyat_"),
];

export const colorSigns: SignInput[] = [
  c("krasnyj", "Красный", "krasnyiy"), c("sinij", "Синий", "siniiy"), c("zheltyj", "Жёлтый", "zheltyiy"), c("zelenyj", "Зелёный", "zelenyiy"),
  c("belyj", "Белый", "belyiy"), c("chernyj", "Чёрный", "chernyiy"), c("rozovyj", "Розовый", "rozovyiy"), c("oranzhevyj", "Оранжевый", "oranzhevyiy"),
  c("korichnevyj", "Коричневый", "korichnevyiy"), c("seryj", "Серый", "seryiy"), c("goluboj", "Голубой", "goluboiy"),
];

/** Категории с естественным порядком, не по алфавиту: цифры — от 1 до 10 (заказчик 2026-11-19). */
export const NATURAL_ORDER: Record<string, string[]> = { cifry: numberSigns.map((s) => s.slug) };

export const numberColorTopics = [
  { slug: "deti-cifry", title: "Цифры", description: "Считаем от одного до десяти.", status: "open", direction: "kids" },
  { slug: "deti-cveta", title: "Цвета", description: "Красный, синий, жёлтый и другие цвета.", status: "open", direction: "kids" },
] as const;

const STATIONS = [
  ["find", "Найди жест", "Посмотри жест и выбери картинку."],
  ["pair", "Собери пару", "Соедини жест и картинку."],
  ["feed", "Накорми друга", "Дай другу то, что он просит жестом."],
  ["route", "Пройди маршрут", "Отвечай верно — и иди дальше."],
  ["diff", "Найди отличие", "Различи похожие жесты."],
  ["exam", "Экзамен", "Покажи, что запомнил, и получи звёзды."],
] as const;
const stations = (topic: string, prefix: string, signs: string[]) =>
  STATIONS.map(([kind, title, summary]) => ({ slug: `${prefix}-${kind}`, topic, title, summary, kind, signs }));

export const numberColorLessons = [
  ...stations("deti-cifry", "cifry", numberSigns.map((s) => s.slug)),
  // Детям — 10 цветов без серого: в играх он сливается с белым и чёрным на картинке.
  ...stations("deti-cveta", "cveta", colorSigns.filter((s) => s.slug !== "seryj").map((s) => s.slug)),
];
