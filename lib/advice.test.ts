import { describe, expect, it } from "vitest";

import { advise } from "./advice";

const categories = [{ slug: "semya", title: "Семья" }, { slug: "priroda", title: "Природа" }, { slug: "gorod", title: "Город" }];
const base = { exams: [], categories, dueCount: 0, fadingLetters: [], nextLesson: { slug: "privet", title: "Привет" } };

describe("советы в кабинете", () => {
  it("с нуля — один совет: первый урок", () => {
    expect(advise(base)).toEqual([expect.objectContaining({ title: "Начните с урока «Привет»", href: "/learn/privet" })]);
  });

  it("слабая категория первой, освоенная ведёт к категории без экзамена, не больше трёх", () => {
    const tips = advise({
      ...base, dueCount: 6, fadingLetters: ["Б", "Ж"],
      exams: [{ slug: "semya", title: "Семья", correct: 4, total: 10 }, { slug: "priroda", title: "Природа", correct: 9, total: 10 }],
    });
    expect(tips).toHaveLength(3);
    expect(tips[0]).toMatchObject({ title: "Стоит повторить «Семья»", href: "/adults/semya/practice" });
    expect(tips[1].title).toBe("Пора повторить 6 жестов");
    expect(tips[2].title).toBe("Буквы забываются: Б, Ж");
  });

  it("освоено всё пробованное — предлагает следующую категорию", () => {
    const tips = advise({ ...base, nextLesson: null, exams: [{ slug: "priroda", title: "Природа", correct: 9, total: 10 }] });
    expect(tips).toEqual([expect.objectContaining({ title: "Категория «Природа» освоена", href: "/adults/semya", action: "Открыть «Семья»" })]);
  });
});
