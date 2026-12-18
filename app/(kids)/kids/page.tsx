import type { Metadata } from "next";

import { KidsPath } from "@/components/kids-path";
import { currentAge, currentDevice, currentWear } from "@/lib/device-server";
import { getKids, getStarBank } from "@/lib/directions";

export const metadata: Metadata = { title: "Детям" };

// Путь по темам (заказчик 2026-12-10: «как в Duolingo — от темы к теме»); текущий шаг — первая непройденная игра.
export default async function KidsPage() {
  const small = (await currentAge()) === "small";
  const device = await currentDevice();
  const [topics, bank] = await Promise.all([getKids(device, "kids", small), getStarBank(device)]);
  if (!topics.some((t) => t.open)) return <p className="m-0 py-20 text-center text-ink-2">Темы готовятся.</p>;
  return <KidsPath topics={topics} world="kids" small={small} wear={await currentWear(bank)} />;
}
