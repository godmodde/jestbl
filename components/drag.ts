"use client";

import { useRef, type MouseEvent, type PointerEvent } from "react";

// Перетаскивание в детских играх (договор, п. 6: drag-and-drop карточек) — поверх обычного нажатия, а не вместо него:
// касание без сдвига остаётся нажатием, поэтому клавиатура и тап работают как раньше. Цель — элемент с data-drop="id".

type Drag = { id: string; el: HTMLElement; x: number; y: number; moved: boolean };

function targetAt(x: number, y: number, self: HTMLElement) {
  for (const el of document.elementsFromPoint(x, y)) {
    if (self.contains(el)) continue;
    const t = el.closest<HTMLElement>("[data-drop]");
    if (t) return t;
  }
  return null;
}

function mark(t: HTMLElement | null) {
  document.querySelectorAll("[data-drop-over]").forEach((n) => n !== t && n.removeAttribute("data-drop-over"));
  t?.setAttribute("data-drop-over", "");
}

/** onDrop(источник, цель). Возвращает пропсы для перетаскиваемого элемента: {...drag(id)}. */
export function useDrag(onDrop: (id: string, target: string) => void) {
  const cur = useRef<Drag | null>(null);
  const justMoved = useRef(false);

  function end(ok: boolean, x = 0, y = 0) {
    const d = cur.current;
    cur.current = null;
    if (!d) return;
    d.el.style.transform = "";
    delete d.el.dataset.dragging;
    const t = ok && d.moved ? targetAt(x, y, d.el) : null;
    mark(null);
    justMoved.current = d.moved;
    if (t?.dataset.drop) onDrop(d.id, t.dataset.drop);
  }

  return (id: string) => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (!e.isPrimary || e.button !== 0) return;
      justMoved.current = false;
      cur.current = { id, el: e.currentTarget, x: e.clientX, y: e.clientY, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const d = cur.current;
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 8) return; // дрожание пальца — ещё нажатие
      d.moved = true;
      d.el.dataset.dragging = "";
      d.el.style.transform = `translate(${dx}px, ${dy}px)`;
      mark(targetAt(e.clientX, e.clientY, d.el));
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => end(true, e.clientX, e.clientY),
    onPointerCancel: () => end(false),
    // После перетаскивания браузер шлёт click — это не нажатие.
    onClickCapture(e: MouseEvent<HTMLElement>) {
      if (!justMoved.current) return;
      justMoved.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
    style: { touchAction: "none" } as const,
  });
}
