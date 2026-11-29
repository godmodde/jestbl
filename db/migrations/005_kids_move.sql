-- Детский алфавит: станция «Нарисуй движение» для букв, где рука движется (договор, п. 3, Блок 1; решение заказчика 2026-11-20).
alter table lessons drop constraint if exists lessons_kind_check;
alter table lessons add constraint lessons_kind_check
  check (kind in ('lesson', 'find', 'pair', 'feed', 'route', 'diff', 'exam', 'trace', 'choose', 'show', 'move'));
