// Плюшевые заголовки детского мира (.plush-abc). С 2026-11-29 пушистые буквы — шрифт заказчика (fluffy-fonts.zip; надпись — обычный текст), с вечера
// 2026-11-29 — Fluffy Pink Caps, перекрашенный фильтрами по буквам (заказчик: «палитру сделай как тут» — скриншот прежних букв). Pink Caps, а не Pastel:
// у него все буквы одной светлоты, поэтому тон ложится ровно. С 2026-12-07 цифры и знаки — тоже шрифтом (пакет заказчика v2,
// design/fluffy-font-v2.mjs); прежние цифры-картинки public/plush/abc не используются.

// 2026-12-07: ярче (насыщенность ↑ при той же светлоте), четвёртый тон — мёд вместо сливы: буквы повторяют четыре плашки сайта
const TONE_COLORS = ["#E25A98", "#1494DF", "#9867E1", "#E39420", "#A82362", "#0C67B5", "#5F319D"];

// Pastel Textile. Перекрашиваем по светлоте, сохраняя ткань и швы исходных букв.
const TEXTILE_TONES = { cherry: "#740F25", sky: "#8EA8C4", honey: "#FFCE69", milk: "#FFF7F9" };
const textileTable = (hex: string, channel: number) => {
  const c = parseInt(hex.slice(1 + channel * 2, 3 + channel * 2), 16) / 255;
  return [c * .32, c * .62, c * .87, c * .96, c + (1 - c) * .13, c + (1 - c) * .48].join(" ");
};

// Знаки с пушистым рисунком в шрифте (design/fluffy-font-v2.mjs: RU + SIGNS; тот же набор — unicode-range в globals.css)
const FLUFFY = /[А-ЯЁа-яё0-9–—\-.,:!?«»()%№₽…+·]/;

/** tone — один тон для всех знаков (0 — розовый, 1 — голубой, 2 — сиреневый, 3 — мёд, 4 — глубокий розовый, 5 — глубокий синий, 6 — глубокий фиолетовый);
 *  без него тона идут по кругу. Буквы, цифры и знаки — шрифтом с фильтром тона (#plush-tN, PlushInk); чего нет в шрифте — детским шрифтом. */
export function PlushText({ text, tone }: { text: string; tone?: number }) {
  let n = 0; // цвет — по порядку букв, пробелы не считаются: соседние буквы не совпадают
  return (
    <>
      <span className="sr-only">{text}</span>
      {/* Слова — отдельными группами: длинный заголовок переносится по словам, а не вылезает за край.
          Внутри слова каждый знак — свой тон (фильтр), всё на одной базовой линии. */}
      <span className="plush-abc" aria-hidden="true">
        {text.split(" ").map((word, wi) => (
          <span key={wi} className="inline-flex flex-none items-baseline">
            {Array.from(word).map((run, i) => {
              if (FLUFFY.test(run)) return <span key={i} className={/\d/.test(run) ? "plush-font plush-digit" : "plush-font"} style={{ filter: `url(#plush-t${tone ?? n++ % 4})` }}>{run}</span>;
              return <span key={i} className="plush-glyph" style={{ color: TONE_COLORS[tone ?? n % 4] }}>{run}</span>;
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
      {/* Плашки и буквы имеют ровную середину, узкий светлый край сверху и более широкий скат снизу. */}
      <filter id="pillow-type" x="-4%" y="-15%" width="108%" height="130%" colorInterpolationFilters="sRGB">
        <feGaussianBlur in="SourceAlpha" stdDeviation="1.25" result="soft" />
        <feOffset in="soft" dy="-1.85" result="raised" />
        <feComposite in="SourceAlpha" in2="raised" operator="out" result="lower" />
        <feFlood floodColor="#200e1e" floodOpacity=".56" result="shade" />
        <feComposite in="shade" in2="lower" operator="in" result="edge" />
        <feOffset in="soft" dy="1.15" result="down" />
        <feComposite in="SourceAlpha" in2="down" operator="out" result="upper" />
        <feFlood floodColor="white" floodOpacity=".40" result="light" />
        <feComposite in="light" in2="upper" operator="in" result="rim" />
        <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="edge" /><feMergeNode in="rim" /></feMerge>
      </filter>
      {Object.entries(TEXTILE_TONES).map(([name, hex]) => (
        <filter key={name} id={`textile-${name}`} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues={textileTable(hex, 0)} />
            <feFuncG type="table" tableValues={textileTable(hex, 1)} />
            <feFuncB type="table" tableValues={textileTable(hex, 2)} />
          </feComponentTransfer>
        </filter>
      ))}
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
