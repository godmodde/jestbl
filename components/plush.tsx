import { PLUSH_ABC, PLUSH_ABC_M } from "@/lib/plush-abc";

// Плюшевые заголовки детского мира (.plush-abc). С 2026-11-29 пушистые буквы — шрифт заказчика (fluffy-fonts.zip; надпись — обычный текст), с вечера
// 2026-11-29 — Fluffy Pink Caps, перекрашенный фильтрами в палитру прежних букв: розовый, голубой, сиреневый, сливовый по кругу
// (заказчик: «палитру сделай как тут» — скриншот прежних букв). Pink Caps, а не Pastel: у него все буквы одной светлоты,
// поэтому тон ложится ровно. Цифр и тире в шрифте нет — они картинками (public/plush/abc, design/fluffy-cut.mjs).

const CAP = 0.0078; // высота прописной в em на 1% из PLUSH_ABC_M: прописная ≈ 0,78 кегля, как у шрифта заголовков
// Цвета тонов — как у файлов public/plush/abc/NN-тон.webp (design/fluffy-cut.mjs, INKS).
const TONE_COLORS = ["#CF6A90", "#4A8FCB", "#9873C6", "#A0648F", "#9A3A62", "#2F68A3", "#5B3C8C"];

const LETTER = /[А-ЯЁа-яё]/;

/** tone — один тон для всех знаков (0 — розовый, 1 — голубой, 2 — сиреневый, 3 — сливовый, 4 — глубокий розовый, 5 — глубокий синий, 6 — глубокий фиолетовый);
 *  без него тона идут по кругу. Буквы — шрифтом с фильтром тона (#plush-tN, PlushInk), цифры и тире — картинками того же тона,
 *  прочие знаки — детским шрифтом. */
export function PlushText({ text, tone }: { text: string; tone?: number }) {
  let n = 0; // цвет — по порядку букв, пробелы не считаются: соседние буквы не совпадают
  return (
    <>
      <span className="sr-only">{text}</span>
      {/* Слова — отдельными группами: длинный заголовок переносится по словам, а не вылезает за край.
          Внутри слова каждая буква — свой тон (фильтр), цифры и тире — картинками, всё на одной базовой линии. */}
      <span className="plush-abc" aria-hidden="true">
        {text.split(" ").map((word, wi) => (
          <span key={wi} className="inline-flex flex-none items-baseline">
            {Array.from(word).map((run, i) => {
              if (LETTER.test(run)) return <span key={i} className="plush-font" style={{ filter: `url(#plush-t${tone ?? n++ % 4})` }}>{run}</span>;
              const k = PLUSH_ABC.indexOf(run);
              if (k < 0) return (
                <span key={i} className="plush-glyph" style={{ color: TONE_COLORS[tone ?? n % 4] }}>{run}</span>
              );
              const [w, h, d] = PLUSH_ABC_M[k];
              return (
                // eslint-disable-next-line @next/next/no-img-element -- готовые webp с прозрачностью, размер задан в em
                <img key={i} src={`/plush/abc/${String(k + 1).padStart(2, "0")}-${tone ?? n++ % 4}.webp`} alt="" decoding="async"
                  className="flex-none" style={{ width: `${w * CAP}em`, height: `${h * CAP}em`, transform: d ? `translateY(${d * CAP}em)` : undefined }} />
              );
            })}
          </span>
        ))}
      </span>
    </>
  );
}

/** Фильтры тонов пушистых букв (#plush-t0…6, по TONE_COLORS). Буква Pink Caps переводится в светлоту и раскрашивается по шкале тона:
 *  тени — тон ×0,22…0,64, основа ≈ тон, светлые волоски — к белому на 4–50 %. Ворс и блики шрифта остаются, меняется только цвет.
 *  Шкала подобрана по скриншоту заказчика (прежние буквы-картинки). Тень — едва заметная, 1 px (правка заказчика 2026-11-29: «мягко, без контуров»).
 *  Один раз на страницу, в корневом макете. */
const TONE_STOPS = [0.22, 0.44, 0.64, 0.84, 1.04, 1.5]; // светлота 0…1 → <1: доля тона, >1: тон + доля пути к белому
const toneTable = (hex: string, i: number) => {
  const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return TONE_STOPS.map((k) => (k <= 1 ? c * k : c + (k - 1) * (1 - c)).toFixed(3)).join(" ");
};
export function PlushInk() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" className="absolute">
      {TONE_COLORS.map((hex, t) => (
        <filter key={t} id={`plush-t${t}`} x="-4%" y="-4%" width="108%" height="112%" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0" />
          <feComponentTransfer result="tone">
            <feFuncR type="table" tableValues={toneTable(hex, 0)} /><feFuncG type="table" tableValues={toneTable(hex, 1)} /><feFuncB type="table" tableValues={toneTable(hex, 2)} />
          </feComponentTransfer>
          <feDropShadow in="tone" dx="0" dy="1" stdDeviation="0.8" floodColor="#2B1838" floodOpacity="0.1" />
        </filter>
      ))}
    </svg>
  );
}
