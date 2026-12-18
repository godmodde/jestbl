import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { KidsPath } from "@/components/kids-path";
import { currentAge, currentDevice, currentWear } from "@/lib/device-server";
import { getKids, getStarBank } from "@/lib/directions";

export const metadata: Metadata = { title: "Буквы · Детям" };

// Детский алфавит (решение заказчика 2026-11-10) — путь по группам букв, задания по очереди (заказчик 2026-12-10: «как в Duolingo»).
export default async function KidsAlphabetPage() {
  // Малышам 3–5 буквы рано (сверка с заказчиком 2026-11-10).
  if ((await currentAge()) === "small") redirect("/kids");
  const device = await currentDevice();
  const [groups, bank] = await Promise.all([getKids(device, "kids-alphabet"), getStarBank(device)]);
  if (!groups.some((g) => g.open)) return <p className="m-0 py-20 text-center text-ink-2">Буквы готовятся.</p>;
  return <KidsPath topics={groups} world="kids-alphabet" small={false} wear={await currentWear(bank)} />;
}
