import { describe, expect, it } from "vitest";

import { ITEMS, newlyUnlocked, nextItem, parseWear, serializeWear, toggleWear, unlocked } from "./friend";

describe("вещи мишки", () => {
  it("пороги растут, первая вещь открыта сразу", () => {
    expect(ITEMS[0].stars).toBe(0);
    ITEMS.slice(1).forEach((it, i) => expect(it.stars).toBeGreaterThan(ITEMS[i].stars));
  });

  it("открытое и новое по копилке", () => {
    expect(unlocked(0).map((i) => i.id)).toEqual(["bow"]);
    expect(unlocked(10).map((i) => i.id)).toEqual(["bow", "cap", "glasses", "scarf"]);
    expect(newlyUnlocked(5, 15).map((i) => i.id)).toEqual(["glasses", "scarf", "balloon"]);
    expect(newlyUnlocked(15, 15)).toEqual([]);
    expect(nextItem(10)?.id).toBe("balloon");
    expect(nextItem(999)).toBeNull();
  });

  it("cookie: только открытые, по одной на место, мусор отбрасывается", () => {
    expect(parseWear("bow.crown.glasses", 6)).toEqual(["bow", "glasses"]);
    expect(parseWear("glasses.sunglasses", 20)).toEqual(["sunglasses"]);
    expect(parseWear("<script>..x", 99)).toEqual([]);
    expect(parseWear(undefined, 99)).toEqual([]);
  });

  it("надеть заменяет вещь того же места, повторное нажатие снимает", () => {
    let wear = toggleWear([], "cap");
    wear = toggleWear(wear, "bow");
    expect(wear).toEqual(["cap", "bow"]);
    wear = toggleWear(wear, "crown");
    expect(wear).toEqual(["bow", "crown"]);
    expect(toggleWear(wear, "bow")).toEqual(["crown"]);
    expect(serializeWear(["bow", "crown"])).toBe("bow.crown");
  });
});
