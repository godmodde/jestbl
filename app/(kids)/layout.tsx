import Link from "next/link";

import { FriendBear } from "@/components/friend";
import { AgeChip, AgePicker } from "@/components/kids-age";
import { Icon, PavMark } from "@/components/ui";
import { currentAge, currentDevice, currentWear } from "@/lib/device-server";
import { getStarBank } from "@/lib/directions";
import { plural } from "@/lib/plural";

// Детский мир — своя шапка без взрослого меню (решение заказчика 2026-10-10): ребёнок не потеряется, взрослый выйдет одной кнопкой.
// Возраст выбирается при первом входе (сверка с заказчиком 2026-11-10); копилка звёзд — в шапке.
export default async function KidsLayout({ children }: { children: React.ReactNode }) {
  const [age, device] = await Promise.all([currentAge(), currentDevice()]);
  const bank = age ? await getStarBank(device) : 0;
  const wear = await currentWear(bank);
  return (
    <>
      <header className="shell flex min-h-[76px] items-center justify-between gap-3 max-md:min-h-[64px] sm:gap-6">
        <Link href="/kids" className="flex items-center gap-2.5" aria-label="Детский альбом">
          {/* На телефоне знак ниже: в шапке ещё копилка с мишкой, возраст и выход. */}
          <PavMark className="max-sm:h-11 max-sm:w-auto" />
          <span className="rounded-full bg-track px-2.5 py-1 text-[13px] leading-none font-semibold text-ink max-sm:hidden">Детям</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          {age && (
            <>
              {/* Копилка и мишка — одна кнопка: звёзды открывают его вещи (договор, п. 3: аватар и инвентарь). */}
              <Link href="/kids/friend" aria-label={`В копилке ${bank} ${plural(bank, ["звезда", "звезды", "звёзд"])}. Мой мишка`}
                className="inline-flex min-h-14 items-center gap-1.5 rounded-full pr-1 pl-2 font-display text-xl font-semibold text-star-ink tabular-nums transition-colors hover:bg-track">
                <span className="inline-flex text-star"><Icon name="star-fill" size={22} /></span>{bank}
                <FriendBear wear={wear} className="ml-1 w-10 max-[379px]:hidden" />
              </Link>
              <AgeChip age={age} />
            </>
          )}
          <Link href="/learn" aria-label="Выйти" className="inline-flex min-h-14 items-center gap-2 rounded-full px-3 font-medium text-ink-2 transition-colors hover:bg-track hover:text-ink sm:px-4">
            <Icon name="back" /> <span className="max-sm:sr-only">Выйти</span>
          </Link>
        </div>
      </header>
      <main className="kids-world shell pt-2 pb-20">{age ? children : <AgePicker />}</main>
    </>
  );
}
