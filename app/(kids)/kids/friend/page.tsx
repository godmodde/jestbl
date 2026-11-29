import type { Metadata } from "next";
import Link from "next/link";

import { FriendRoom } from "@/components/friend-room";
import { PlushText } from "@/components/plush";
import { Icon } from "@/components/ui";
import { currentDevice, currentWear } from "@/lib/device-server";
import { getStarBank } from "@/lib/directions";

export const metadata: Metadata = { title: "Мой мишка · Детям" };

// Кабинет ребёнка (договор, п. 3): мишка-друг и вещи за звёзды из экзаменов.
export default async function FriendPage() {
  const bank = await getStarBank(await currentDevice());
  return (
    <div className="grid gap-10 md:gap-12">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/kids" className="inline-flex min-h-14 items-center gap-2 rounded-full pr-4 font-medium text-ink-2 hover:text-ink">
          <Icon name="back" /> Альбом
        </Link>
        <h1 className="m-0 font-display text-[clamp(32px,4vw,52px)] leading-none font-semibold tracking-[-0.03em]"><PlushText text="Мой мишка" /></h1>
      </header>
      <FriendRoom bank={bank} initial={await currentWear(bank)} />
    </div>
  );
}
