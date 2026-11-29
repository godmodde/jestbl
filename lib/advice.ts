import { plural } from "./plural";

// Советы в кабинете (договор, п. 3: «вывод индивидуальных советов по обучению»; ТЗ, п. 7). Это правила по истории учёбы,
// а не ИИ: слабая категория в экзамене, жесты к повторению, забытые буквы, освоенная категория, следующий урок. Не больше трёх.

export type Tip = { tone: "repeat" | "next"; title: string; text: string; href: string; action: string };

type Input = {
  /** Последняя попытка экзамена по каждой категории. */
  exams: { slug: string; title: string; correct: number; total: number }[];
  /** Категории в порядке библиотеки — откуда брать «что дальше». */
  categories: { slug: string; title: string }[];
  dueCount: number;
  /** Буквы со статусом «пора повторить». */
  fadingLetters: string[];
  nextLesson: { slug: string; title: string } | null;
};

const WEAK = 0.7, STRONG = 0.85;

export function advise({ exams, categories, dueCount, fadingLetters, nextLesson }: Input): Tip[] {
  const tips: Tip[] = [];
  const graded = exams.filter((e) => e.total > 0).map((e) => ({ ...e, share: e.correct / e.total }));

  const weak = graded.filter((e) => e.share < WEAK).sort((a, b) => a.share - b.share)[0];
  if (weak) tips.push({
    tone: "repeat", title: `Стоит повторить «${weak.title}»`,
    text: `В последнем экзамене — ${weak.correct} из ${weak.total}.`, href: `/adults/${weak.slug}/practice`, action: "Потренироваться",
  });

  if (dueCount > 0) tips.push({
    tone: "repeat", title: `Пора повторить ${dueCount} ${plural(dueCount, ["жест", "жеста", "жестов"])}`,
    text: "Вспомните их, пока не забылись.", href: "/review", action: "Повторить",
  });

  if (fadingLetters.length > 0) tips.push({
    tone: "repeat", title: `Буквы забываются: ${fadingLetters.slice(0, 4).join(", ")}${fadingLetters.length > 4 ? "…" : ""}`,
    text: "Пересмотрите их в алфавите.", href: "/alphabet", action: "К алфавиту",
  });

  const strong = graded.filter((e) => e.share >= STRONG).sort((a, b) => b.share - a.share)[0];
  const tried = new Set(exams.map((e) => e.slug));
  const fresh = categories.find((c) => !tried.has(c.slug));
  if (strong && fresh) tips.push({
    tone: "next", title: `Категория «${strong.title}» освоена`,
    text: `Можно двигаться дальше: попробуйте «${fresh.title}».`, href: `/adults/${fresh.slug}`, action: `Открыть «${fresh.title}»`,
  });

  if (nextLesson) tips.push({
    tone: "next", title: tips.length ? `Следующий урок: «${nextLesson.title}»` : `Начните с урока «${nextLesson.title}»`,
    text: "Короткий урок: смотрим, разбираем, пробуем.", href: `/learn/${nextLesson.slug}`, action: "Начать",
  });

  return tips.slice(0, 3);
}
