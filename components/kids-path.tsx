import { FriendBear } from "@/components/friend";
import { WorldSwitch } from "@/components/kids-album";
import { LearningPath, type PathUnit } from "@/components/learning-path";
import { PlushText } from "@/components/plush";
import type { KidsTopic, KidsWorld } from "@/lib/directions";
import { plural } from "@/lib/plural";

// Детский путь: тема (или группа букв) — плашка с пушистым названием, игры — шаги, наклейки — посередине, экзамен — в конце.
// «Слова темы» открывают прежний альбом темы: там видео каждого жеста и вклеенные наклейки.
export function KidsPath({ topics, world, small, wear }: { topics: KidsTopic[]; world: KidsWorld; small: boolean; wear: string[] }) {
  const letters = world === "kids-alphabet";
  const units: PathUnit[] = topics.map((t, i) => ({
    key: t.slug, title: <PlushText text={t.title} />, plainTitle: t.title, tone: (["a", "b", "c", "d"] as const)[i % 4],
    subtitle: `${t.stations.length} ${plural(t.stations.length, letters ? ["задание", "задания", "заданий"] : ["игра", "игры", "игр"])} · ${t.stickers.length} ${plural(t.stickers.length, letters ? ["буква", "буквы", "букв"] : ["наклейка", "наклейки", "наклеек"])}`,
    words: { href: `/kids/${t.slug}`, label: letters ? "Буквы группы" : "Слова темы" }, stars: t.stars, soon: t.status === "soon",
    nodes: t.stations.map((s) => ({ key: `${t.slug}/${s.slug}`, kind: s.kind, title: s.title, href: `/kids/${t.slug}/${s.slug}`, done: s.completed, open: s.open })),
    reward: letters ? undefined : { href: `/kids/${t.slug}`, got: t.stickers.filter((s) => s.earned).length, total: t.stickers.length },
  }));
  return (
    <div className="grid gap-10">
      <h1 className="sr-only">{letters ? "Буквы" : "Темы"}</h1>
      {/* Малышам 3–5 буквы рано — у них только темы. */}
      {!small && <WorldSwitch world={world} />}
      <LearningPath units={units} cta="Играть" mascot={<FriendBear wear={wear} className="w-full" />}>
        <p className="m-0 font-display text-lg font-semibold">{letters ? "Группы букв" : "Темы"}</p>
      </LearningPath>
    </div>
  );
}
