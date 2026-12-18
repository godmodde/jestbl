// Логотип pAv: p и v ниже (p — с хвостиком под строкой, как на рисунке заказчика).
// Цвета (заказчик 2026-11-29): p и A — исходные, v — жёлтая, голубые пятна перекрашены (V_TONE). Прежде: p фиолетовая, v розовая (2026-11-19).
// Промежутки: ближайшие точки соседних букв (с ворсом) — на равном расстоянии, соразмерном внутренним просветам (дырка p, треугольник A).
// Запуск: node design/logo-pav.mjs [папка-вывода/] [промежуток, доля ширины просвета] — по умолчанию в logo/, 0.55.
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";
const dir = "/home/coder/novi/project/gluhonemye/logo/";
const OUT = process.argv[2] ?? dir;
const GAP = Number(process.argv[3] ?? 0.55);
const COUNTER = 0.125; // ширина просветов p и A — около 12,5% высоты A (измерено по строкам)
// Исходники — WebP без потерь (2026-11-20); PNG-оригиналы — в archive/.
const A = dir + "Пушистая буква A с рожками.webp", PV = dir + "Пушистые буквы «p» и «v».webp";
const trim = (src, box) => sharp(src).extract(box).png().toBuffer().then((b) => sharp(b).trim({ threshold: 10 }).png().toBuffer({ resolveWithObject: true }));
const a = await trim(A, { left: 424, top: 8, width: 933, height: 879 });
const p0 = await trim(PV, { left: 106, top: 26, width: 767, height: 853 });
const v0 = await trim(PV, { left: 873, top: 26, width: 871, height: 853 });
const H = a.info.height;
const X = 0.62;                // высота строчных от линии, доля высоты A
const xTop = Math.round(H * (1 - X));
// LAYOUT=orig — раскладка исходного логотипа заказчика (снято со скриншота 2200×985, где «A» в масштабе исходника): «p» и «v» высотой
// 598/879 от «A», все три на одной линии, почти касаются; центры букв по x — 268, 1002,5, 1780,5 от левого края «p».
const ORIG = process.env.LAYOUT === "orig";
const pH = ORIG ? Math.round(H * 598 / 879) : Math.round((H * X) / 0.73); // у p округлая часть — верхние 73%: она встаёт в строчные, хвостик уходит под строку
const vH = ORIG ? Math.round(H * 598 / 879) : Math.round(H * X);

// Перекраска p: тёмный мех и светлые пятна получают свои оттенки, насыщенность ниже — спокойнее рядом с A и v.
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
function hsl2rgb(h, s, l) { const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [f(0), f(8), f(4)].map((x) => Math.round(x * 255)); }
const lerpHue = (a, b, t) => { const d = ((b - a + 540) % 360) - 180; return (a + d * t + 360) % 360; };
async function recolor(buf, base, spot, cut = 0.42) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const [, s, l] = rgb2hsl(data[i], data[i + 1], data[i + 2]);
    const t = Math.min(1, Math.max(0, (l - cut) / 0.18)); // 0 — тёмный мех, 1 — светлые пятна
    const h = lerpHue(base.h, spot.h, t);
    const ns = s * (base.s + (spot.s - base.s) * t);
    const nl = Math.min(0.95, l + (base.l + (spot.l - base.l) * t));
    [data[i], data[i + 1], data[i + 2]] = hsl2rgb(h, ns, nl);
  }
  return sharp(data, { raw: info }).png().toBuffer();
}
const ALL = {
  purple: { base: { h: 282, s: 0.5, l: 0.06 }, spot: { h: 335, s: 0.55, l: 0.02 } }, // фиолетовая, розовые пятна
  pink: { base: { h: 338, s: 0.5, l: 0.16 }, spot: { h: 272, s: 0.42, l: 0.02 }, cut: 0.6 }, // сиреневые — только самые светлые места   // розовая, фиолетовые пятна
};
// «p» (P_TONE, 2026-11-29): исходная, розовая или фиолетовая с бирюзовыми пятнами, как мех «A». Прежний выбор (2026-11-19) — purple.
const pTone = process.env.P_TONE ?? "violetDeep"; // заказчик 2026-11-29: фиолетовая с розовыми пятнами (оттенок — глубже пятен «A»); до этого pinkTealA
// fur / spot — опорный цвет меха и пятен (null: свой у «p»), shift — сдвиг меха в Lab [L, a, b], k — доля собственного разброса оттенков.
const P_TONES = { original: null, purple: ALL.purple, pinkTealA: { spot: "TEAL", k: 0.55 }, purpleTealA: { fur: "LILAC", spot: "TEAL", k: 0.4 },
  // 2026-11-29, третий круг: фиолетовая с розовыми пятнами (пятна — свои светло-розовые у «p»), оттенок фиолетового на выбор
  // свои пятна «p» после перекраски уходили в лососевый — пятна берём холодным розовым «p» (PINK), spotShift — сдвиг пятен в Lab
  violetA: { fur: "LILAC", spot: "PINK", spotShift: [0, 8, -6], k: 0.4 }, violetDeep: { fur: "LILAC", shift: [-9, 4, -2], spot: "PINK", spotShift: [0, 8, -6], k: 0.4 },
  violetPlum: { fur: "LILAC", shift: [-6, 14, 4], spot: "PINK", spotShift: [0, 8, -6], k: 0.4 },
  // 2026-11-30, демо «до/после»: та же фиолетовая, пятна — бирюза меха «A»
  violetTeal: { fur: "LILAC", shift: [-9, 4, -2], spot: "TEAL", k: 0.4 },
  // розовая с бирюзой: мех — розовый «p» (средний), иначе без светлых пятен исходный мех читается малиновым
  pinkTeal: { fur: "PINK", shift: [-10, -2, -4], spot: "TEAL", k: 0.35 }, // приглушённый розовый (2026-11-30)
  // 2026-11-30, палитра заказчика (A и v исходные): вся гамма «p» спокойнее — мех и свои светлые пятна в одном тоне.
  // Исходная «p»: мех L41 a62 b15, пятна L68 a48 b−2; здесь хрома примерно вдвое ниже.
  purpleSoft: { furLab: [43, 31, -39], spotLab: [71, 20, -25], k: 0.4 },
  // тот же фиолетовый, светлые пятна — жёлтый меха «v» (заказчик 2026-11-30)
  purpleYellow: { furLab: [43, 31, -39], spot: "YELLOW", k: 0.4 },
  pinkSoft: { furLab: [54, 40, 3], spotLab: [77, 24, -1], k: 0.4 } };
// P_LAB / V_LAB — цвета «p» и «v» напрямую в Lab: '{"fur":[L,a,b],"spot":[L,a,b],"k":0.4}' (подбор вариантов, design/logo-variants.mjs)
const P_LAB = process.env.P_LAB ? JSON.parse(process.env.P_LAB) : null, V_LAB = process.env.V_LAB ? JSON.parse(process.env.V_LAB) : null;
const P_HUE = process.env.P_HUE ? JSON.parse(process.env.P_HUE) : null, V_HUE = process.env.V_HUE ? JSON.parse(process.env.V_HUE) : null;
const PALETTES = process.env.P_FROM_V ? { fromv: { fromV: true } } : P_HUE ? { hue: { hue: P_HUE } } : P_LAB ? { custom: { furLab: P_LAB.fur, spotLab: P_LAB.spot, k: P_LAB.k ?? 0.4, blobs: !!P_LAB.blobs } } : { [pTone]: P_TONES[pTone] };

// «v»: жёлтый мех выбивался (заказчик 2026-11-19) — перекрашиваем только жёлтые пиксели (тон 20–80°), голубые пятна остаются.
// Новый тон — из соседей: розовый пятен «p» или сиреневый пятен «A»; светлота и ворс сохраняются, насыщенность приглушена.
async function recolorV(buf, hue, sat, lift = 0, spot = null) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const [h, s, l] = rgb2hsl(data[i], data[i + 1], data[i + 2]);
    // Пятна (голубые, тон 160–250°) — в свой тон, если задан.
    if (spot && h >= 160 && h <= 250) {
      const [r, g, b] = hsl2rgb(spot[0], Math.min(1, s * spot[1]), Math.min(0.95, Math.max(0.05, l + spot[2])));
      data[i] = r; data[i + 1] = g; data[i + 2] = b; continue;
    }
    const w = h >= 20 && h <= 80 ? 1 : h > 80 && h < 110 ? (110 - h) / 30 : h > 0 && h < 20 ? h / 20 : 0; // мягкая граница с голубыми пятнами
    if (!w) continue;
    const [r, g, b] = hsl2rgb(hue, Math.min(1, s * sat), Math.min(0.95, Math.max(0.05, l - 0.08 + lift)));
    data[i] = Math.round(data[i] * (1 - w) + r * w); data[i + 1] = Math.round(data[i + 1] * (1 - w) + g * w); data[i + 2] = Math.round(data[i + 2] * (1 - w) + b * w);
  }
  return sharp(data, { raw: info }).png().toBuffer({ resolveWithObject: true });
}

// Жёлтая «v» с перекрашенными пятнами (2026-11-29). По тону нельзя: ворсинки на стыке — смесь жёлтого и голубого, почти серые
// с прозеленью, и рядом с новым пятном дают грязную кайму. Поэтому в Lab: доля голубого t — проекция цвета на ось жёлтый → голубой,
// и к пикселю прибавляется t × (новое пятно − голубой). Чистый жёлтый не меняется, смесь становится смесью жёлтого с новым цветом.
const lin = (c) => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const gam = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
const fL = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, fLi = (t) => t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787;
function rgb2lab(r, g, b) {
  [r, g, b] = [r, g, b].map(lin);
  const x = fL((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = fL(0.2126 * r + 0.7152 * g + 0.0722 * b), z = fL((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function lab2rgb(L, A, B) {
  const y = (L + 16) / 116, x = fLi(A / 500 + y) * 0.95047, yy = fLi(y), z = fLi(y - B / 200) * 1.08883;
  return [3.2406 * x - 1.5372 * yy - 0.4986 * z, -0.9689 * x + 1.8758 * yy + 0.0415 * z, 0.0557 * x - 0.204 * yy + 1.057 * z].map(gam);
}
// Средний цвет чистых пикселей заданного тона (насыщенность > 0,45) — опорные точки для пятен.
async function meanLab(buf, h0, h1, l0 = 0, l1 = 1) {
  const { data } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const sum = [0, 0, 0]; let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const [h, s, l] = rgb2hsl(data[i], data[i + 1], data[i + 2]);
    if (s < 0.45 || h < h0 || h > h1 || l < l0 || l > l1) continue;
    rgb2lab(data[i], data[i + 1], data[i + 2]).forEach((c, k) => (sum[k] += c)); n++;
  }
  return sum.map((c) => c / n);
}
// F — новый цвет меха (по умолчанию мех остаётся жёлтым): к пикселю ещё прибавляется (1 − t) × (F − жёлтый).
// k — доля собственного разброса цвета (оттенков) пикселя относительно линии смеси: у жёлтого меха оранжевые тени,
// при перекраске в розовый они уходят в коралловый — для нового меха разброс приглушаем; светлота (ворс, тени) остаётся вся.
// dims — по каким осям Lab искать долю пятна: у «v» мех и пятна различаются цветом (a, b), у «p» — светлотой (L, a, b).
// Только оттенок (заказчик 2026-12-02: «не меняй мех — ничего, кроме оттенка»): светлота пикселя не трогается вовсе.
// Цвет пикселя = опорный цвет его класса (мех → пятно по доле t) + собственное отклонение пикселя, повёрнутое и растянутое
// так же, как опорный цвет. Ворс, тени, блики и рисунок пятен остаются исходными, меняются a, b.
// Переход мех → пятно сужен (smoothstep 0,2–0,8): иначе по краю пятна полоса промежуточного оттенка (между бирюзой и фиолетом — синяя).
// В пятне собственный разброс пикселя ослаблен вдвое: светлые ядра пятен «p» иначе остаются почти белыми, а у «v» пятна сочные.
function hueOnly(px, t0, S0, S1, T0, T1) {
  const x = Math.min(1, Math.max(0, (t0 - 0.2) / 0.6)), t = x * x * (3 - 2 * x);
  const sa = S0[1] + t * (S1[1] - S0[1]), sb = S0[2] + t * (S1[2] - S0[2]), ta = T0[1] + t * (T1[1] - T0[1]), tb = T0[2] + t * (T1[2] - T0[2]);
  const cs = Math.hypot(sa, sb), ct = Math.hypot(ta, tb), rot = Math.atan2(tb, ta) - Math.atan2(sb, sa), sc = cs > 4 ? Math.min(2.5, ct / cs) : 1;
  const kr = 1 - 0.5 * t, ra = (px[1] - sa) * kr, rb = (px[2] - sb) * kr, co = Math.cos(rot) * sc, si = Math.sin(rot) * sc;
  return [px[0], ta + ra * co - rb * si, tb + ra * si + rb * co];
}
const lchToLab = ([C, h]) => [0, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)];
async function respotV(buf, Y, B, T, F = Y, k = 1, dims = [1, 2], hue = false) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const len = dims.reduce((acc, j) => acc + (B[j] - Y[j]) ** 2, 0);
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const [L, a, b] = rgb2lab(data[i], data[i + 1], data[i + 2]);
    const px = [L, a, b], t = Math.min(1, Math.max(0, dims.reduce((acc, j) => acc + (px[j] - Y[j]) * (B[j] - Y[j]), 0) / len));
    const out = hue ? hueOnly(px, t, Y, B, F, T) : [0, 1, 2].map((j) => {
      const base = Y[j] + t * (B[j] - Y[j]), to = F[j] + t * (T[j] - F[j]);
      return to + (px[j] - base) * (j ? k : 1);
    });
    [data[i], data[i + 1], data[i + 2]] = lab2rgb(...out);
  }
  return sharp(data, { raw: info }).png().toBuffer({ resolveWithObject: true });
}
// «p»: светлые пятна по светлоте отдельных пикселей не найти — светлые и кончики ворса (особенно по краю силуэта), а верх буквы
// освещён целиком. Поэтому маска пятен — полосовой фильтр светлоты: размытие 10 px минус размытие 45 px (оба с учётом прозрачности,
// чтобы фон не темнил край). Свет сверху и отдельные ворсинки уходят, остаются светлые клочья-пятна. Пятном считаем верхние ~20%
// по этому фильтру (порог по перцентилям, переход узкий — меньше мути на стыке розового и бирюзы).
// Дальше как у «v»: мех F0 → F1, пятно S0 → T, собственный разброс пикселя (ворс, тени) сохраняется.
// g — сколько рисунка ворса (светлота пикселя минус размытая) добавить к маске: край пятна получается пушистым, а не «нарисованным».
async function respotP(buf, F0, S0, T, F1 = F0, k = 0.5, q0 = 0.66, q1 = 0.8, g = Number(process.env.P_G ?? 0.6), hue = false, SL = S0[0], FL = F0[0], soft = 0.07, lut = null, kHair = 0.5, vol = 0.6, kSpot = 1) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height, lab = new Float32Array(n * 3), lm = Buffer.alloc(n), am = Buffer.alloc(n);
  for (let p = 0; p < n; p++) {
    const i = p * 4, c = rgb2lab(data[i], data[i + 1], data[i + 2]);
    lab.set(c, p * 3); am[p] = data[i + 3]; lm[p] = Math.round(Math.min(100, Math.max(0, c[0])) * 2.55 * data[i + 3] / 255);
  }
  const raw = { width: info.width, height: info.height, channels: 1 };
  const blur = (b, sg) => sharp(b, { raw }).blur(sg).extractChannel(0).raw().toBuffer(); // без extractChannel sharp отдаёт 3 канала
  const [l1, a1, l2, a2] = await Promise.all([blur(lm, 10), blur(am, 10), blur(lm, 45), blur(am, 45)]);
  const D = new Float32Array(n).fill(NaN), inside = [];
  for (let p = 0; p < n; p++) if (am[p] && a1[p] && a2[p]) {
    const own = lab[p * 3] / 100, near = l1[p] / a1[p];
    D[p] = near - l2[p] / a2[p] + g * (own - near);
    if (am[p] > 200) inside.push(D[p]);
  }
  inside.sort((x, y) => x - y);
  let farMean = 0, fc = 0; for (let p = 0; p < n; p++) if (am[p] > 200 && a2[p]) { farMean += (l2[p] / a2[p]) * 100; fc++; } farMean /= fc;
  const lo = inside[Math.floor(inside.length * q0)], hi = inside[Math.floor(inside.length * q1)];
  for (let p = 0; p < n; p++) {
    if (Number.isNaN(D[p])) continue;
    // У края силуэта кончики ворса светлые от контурного света — там пятна гасим (по размытой прозрачности).
    const x = Math.min(1, Math.max(0, (D[p] - lo) / (hi - lo))), e = Math.min(1, Math.max(0, (a1[p] / 255 - 0.72) / 0.24));
    let t = x * x * (3 - 2 * x) * e * e * (3 - 2 * e);
    // Только оттенок: каждый пиксель — либо мех, либо пятно, по светлоте (заказчик 2026-12-02: «на p только 2 оттенка вместо трёх»).
    // Иначе светлые ореолы вокруг пятен оставались цветом меха, только светлым, — читались третьим оттенком. Порог — середина
    // между светлотой меха и пятен; светлота с окрестностью 10 px, чтобы отдельные волоски не рябили.
    if (hue) { const lc = 0.55 * (l1[p] / a1[p]) + 0.45 * (lab[p * 3] / 100), mid = (F0[0] + S0[0]) / 200, z = Math.min(1, Math.max(0, (lc - mid + soft / 2) / soft)); t = z * z * (3 - 2 * z); }
    // Каждая зона — один оттенок, как у «v»: тёмные края пятен подтягиваются к светлоте пятна (жёлтый иначе уходит в оливковый),
    // светлые ореолы меха — к светлоте меха. Сдвигается только крупная светлота (окрестность 10 px), рисунок волосков остаётся.
    // Полосы и ореолы (светлота окрестности 10 px) сводятся к светлоте своей зоны на 80 %; волоски (L − окрестность) и общий объём
    // буквы (окрестность 45 px) остаются. SL — светлота пятен (по умолчанию исходная; жёлтым нужна светлее, иначе оливковый).
    let dL = 0;
    if (hue) { const near = (l1[p] / a1[p]) * 100, far = (l2[p] / a2[p]) * 100, target = FL + t * (SL - FL) + vol * (far - farMean); dL = 0.8 * (target - near) + 0.2 * (1 - t) * (FL - F0[0]);
      // мех осветлён (светлые цвета, как у «v») — тени между волосками мельче, как на светлом мехе «v», иначе ворс выглядит исцарапанным
      const kF = FL > F0[0] + 10 ? kHair : 1; dL += (kF - 1) * (1 - t) * (lab[p * 3] - near) + (kSpot - 1) * t * (lab[p * 3] - near); } // FL — своя светлота меха (светлые цвета «как у v»)
    let out = hue ? hueOnly([lab[p * 3] + dL, lab[p * 3 + 1], lab[p * 3 + 2]], t, F0, S0, F1, T)
      : [0, 1, 2].map((j) => F1[j] + t * (T[j] - F1[j]) + (lab[p * 3 + j] - (F0[j] + t * (S0[j] - F0[j]))) * (j ? k : 1));
    if (hue && lut) {
      const sp = hueOnly([out[0], lab[p * 3 + 1], lab[p * 3 + 2]], 1, F0, S0, F1, T), xx = Math.min(1, Math.max(0, (t - 0.2) / 0.6)), tt = xx * xx * (3 - 2 * xx);
      const rf = lut[Math.max(0, Math.min(100, Math.round(FL)))], rot = Math.atan2(F1[2], F1[1]) - Math.atan2(rf[1], rf[0]), cr = Math.cos(rot), sr = Math.sin(rot);
      const [la0, lb0] = lut[Math.max(0, Math.min(100, Math.round(out[0])))], la = la0 * cr - lb0 * sr, lb = la0 * sr + lb0 * cr;
      out = [out[0], la + tt * (sp[1] - la), lb + tt * (sp[2] - lb)];
    }
    [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]] = lab2rgb(...out);
  }
  return sharp(data, { raw: info }).png().toBuffer();
}
// «p» в стиле «A» и «v» — два тона: ровный мех и круглые пятна (заказчик 2026-12-02: «на p на один тон пятнышек больше»).
// У исходной «p» тёмные полосы и светлые пучки — третий тон. Из светлоты вырезается средний масштаб (размер этих пятен):
// L − L(σ 7 %) + L(σ 20 %) — остаются ворс и общий объём. Пятна новые: неровные круги размером как у «A» (как у «v»: крупные овалы r 10–15 % высоты «p», ~40 % площади),
// край пушистый — по рисунку ворса. Раскладка пятен одна для всех цветов (seed), меняются только краски.
// Мех «A» на «p» (заказчик 2026-12-02: «мех p должен быть в стиле остальных букв»). У исходной «p» мех другой — короткие пучки;
// у «A» и «v» длинный расчёсанный ворс. Фактура переносится лоскутами (image quilting): из «A» берётся светлота ворса без пятен
// и без общего объёма (L − размытие σ 5 %: волоски и пряди остаются), лоскуты ~22 % высоты «p» кладутся сеткой с перекрытием; для каждого из 60 случайных лоскутов
// считается расхождение на перекрытии с уже уложенным — берётся лучший, шов растушёвывается. Масштаб 1:1 — ворс той же толщины.
async function quiltFromA(aPng, W, Hh, seed = 7) {
  const { data, info } = await sharp(aPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width, h = info.height, n = w * h, raw1 = { width: w, height: h, channels: 1 };
  const L = new Float32Array(n), mk = Buffer.alloc(n), ok = new Uint8Array(n);
  for (let p = 0; p < n; p++) {
    const i = p * 4; if (data[i + 3] < 250) continue;
    const [hh, ss] = rgb2hsl(data[i], data[i + 1], data[i + 2]); L[p] = rgb2lab(data[i], data[i + 1], data[i + 2])[0];
    if (hh > 15 && hh < 70 && ss < 0.7) continue; // рожки
    if ((p / w | 0) < h * 0.12) continue;
    ok[p] = 1; if (hh > 245 && hh < 335 && ss > 0.2) mk[p] = 255;
  }
  const blur = (b, sg) => sharp(b, { raw: raw1 }).blur(sg).extractChannel(0).raw().toBuffer();
  const mks = await blur(mk, 2);
  let fs = 0, fc = 0, ps = 0, pc = 0; for (let p = 0; p < n; p++) if (ok[p]) { if (mks[p] < 60) { fs += L[p]; fc++; } else if (mks[p] > 200) { ps += L[p]; pc++; } }
  const dSpot = fs / fc - ps / pc; // пятна «A» темнее меха — выравниваем, чтобы в фактуре не осталось их краёв
  const lf = Buffer.alloc(n), al = Buffer.alloc(n);
  for (let p = 0; p < n; p++) if (ok[p]) { lf[p] = Math.round(Math.max(0, Math.min(100, L[p] + (mks[p] / 255) * dSpot)) * 2.55); al[p] = 255; }
  const [bl, ba] = await Promise.all([blur(lf, h * 0.05), blur(al, h * 0.05)]);
  const D = new Float32Array(n); let dv = 0, dc = 0;
  for (let p = 0; p < n; p++) if (ok[p] && ba[p] > 150) { D[p] = lf[p] / 2.55 - (bl[p] / ba[p]) * 100; dv += D[p] ** 2; dc++; }
  const dStd = Math.sqrt(dv / dc);
  // допустимые лоскуты: весь квадрат внутри меха (интегральное изображение «плохих» точек)
  const P = Math.round(Hh * 0.22), O = Math.round(P * 0.28), I = new Int32Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) I[(y + 1) * (w + 1) + x + 1] = (ok[y * w + x] && ba[y * w + x] > 150 ? 0 : 1) + I[y * (w + 1) + x + 1] + I[(y + 1) * (w + 1) + x] - I[y * (w + 1) + x];
  const origins = []; for (let y = 0; y + P < h; y += 3) for (let x = 0; x + P < w; x += 3) if (I[(y + P) * (w + 1) + x + P] - I[y * (w + 1) + x + P] - I[(y + P) * (w + 1) + x] + I[y * (w + 1) + x] === 0) origins.push([x, y]);
  let st = seed >>> 0; const rnd = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; };
  const acc = new Float32Array(W * Hh), wsum = new Float32Array(W * Hh), S = P - O;
  for (let gy = -O; gy < Hh; gy += S) for (let gx = -O; gx < W; gx += S) {
    let best = null, bc = Infinity;
    for (let c = 0; c < 60; c++) {
      const [ox, oy] = origins[(rnd() * origins.length) | 0]; let cost = 0, k = 0;
      for (let y = 0; y < P; y += 3) { const ty = gy + y; if (ty < 0 || ty >= Hh) continue; for (let x = 0; x < P; x += 3) { const tx = gx + x; if (tx < 0 || tx >= W) continue; const q = ty * W + tx; if (wsum[q] > 0.05) { cost += (acc[q] / wsum[q] - D[(oy + y) * w + ox + x]) ** 2; k++; } } }
      cost = k ? cost / k : 0; if (cost < bc) { bc = cost; best = [ox, oy]; }
    }
    const [ox, oy] = best;
    for (let y = 0; y < P; y++) { const ty = gy + y; if (ty < 0 || ty >= Hh) continue; const wy = Math.min(1, (y + 1) / O, (P - y) / O);
      for (let x = 0; x < P; x++) { const tx = gx + x; if (tx < 0 || tx >= W) continue; const wt = Math.min(wy, Math.min(1, (x + 1) / O, (P - x) / O)); const q = ty * W + tx; acc[q] += D[(oy + y) * w + ox + x] * wt; wsum[q] += wt; } }
  }
  const out = new Float32Array(W * Hh); let ov = 0;
  for (let q = 0; q < W * Hh; q++) { out[q] = wsum[q] ? acc[q] / wsum[q] : 0; ov += out[q] ** 2; }
  const g = dStd / Math.sqrt(ov / (W * Hh)); // на швах контраст чуть падает — возвращаем к разбросу «A»
  for (let q = 0; q < W * Hh; q++) out[q] *= g;
  return out;
}
// «p» из материала «v» (заказчик 2026-12-03: «буква V — единственный эталон материала, фактуры, рельефа и цветового взаимодействия»).
// Цветной перенос лоскутами (image quilting): из исходной «v» того же масштаба берутся лоскуты меха вместе с цветом — жёлтая пряжа
// и вплетённые голубые пятна. Освещение трубки «v» снимается по классам (мех и пятна отдельно: светлота минус своя размытая
// окрестность плюс среднее класса) — пятна остаются темнее меха, волокна и неоднородность сохраняются. Лоскуты ~17 % высоты
// с перекрытием 30 %; из 120 случайных берётся лучший по расхождению на перекрытии; шов узкий (вес^4) — без смешения жёлтого с
// голубым. От «p» остаются только силуэт, пушистая кромка (её прозрачность) и общий объём буквы (размытая светлота, σ 12 %).
async function pFromV(pPng, vPng, seed = 11) {
  const P = await sharp(pPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), V = await sharp(vPng).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const Wp = P.info.width, Hp = P.info.height, np = Wp * Hp, Wv = V.info.width, Hv = V.info.height, nv = Wv * Hv;
  const blurRaw = (b, w, h, sg) => sharp(b, { raw: { width: w, height: h, channels: 1 } }).blur(sg).extractChannel(0).raw().toBuffer();
  // V: Lab, класс (пятно — голубое), освещение по классам
  const vL = new Float32Array(nv), vA = new Float32Array(nv), vB = new Float32Array(nv), ok = new Uint8Array(nv), isS = new Uint8Array(nv);
  const lf = Buffer.alloc(nv), mf = Buffer.alloc(nv), lsp = Buffer.alloc(nv), ms = Buffer.alloc(nv), al = Buffer.alloc(nv);
  for (let q = 0; q < nv; q++) {
    const i = q * 4; al[q] = V.data[i + 3]; if (V.data[i + 3] < 250) continue; ok[q] = 1;
    [vL[q], vA[q], vB[q]] = rgb2lab(V.data[i], V.data[i + 1], V.data[i + 2]); const [h, sa] = rgb2hsl(V.data[i], V.data[i + 1], V.data[i + 2]);
    const L8 = Math.round(Math.max(0, Math.min(100, vL[q])) * 2.55);
    if (h > 150 && h < 260 && sa > 0.15) { isS[q] = 1; lsp[q] = L8; ms[q] = 255; } else { lf[q] = L8; mf[q] = 255; }
  }
  const sg = Hv * 0.05, [blf, bmf, bls, bms, bal] = await Promise.all([[lf, sg], [mf, sg], [lsp, sg], [ms, sg], [al, 3]].map(([b, s2]) => blurRaw(b, Wv, Hv, s2)));
  let fS = 0, fN = 0, sS = 0, sN = 0; for (let q = 0; q < nv; q++) if (ok[q]) { if (isS[q]) { sS += vL[q]; sN++; } else { fS += vL[q]; fN++; } }
  const fM = fS / fN, sM = sS / sN, vLn = new Float32Array(nv);
  for (let q = 0; q < nv; q++) if (ok[q]) {
    const base = isS[q] ? (bms[q] > 20 ? (bls[q] / bms[q]) * 100 : sM) : (bmf[q] > 20 ? (blf[q] / bmf[q]) * 100 : fM);
    vLn[q] = vL[q] - base + (isS[q] ? sM : fM);
  }
  // 1) основа — жёлтая пряжа: лоскуты ~10 % высоты только из мест «v» без пятен (пятно, разрезанное лоскутом, читалось бы штрихом)
  const integ = (f) => { const I = new Int32Array((Wv + 1) * (Hv + 1)); for (let y = 0; y < Hv; y++) for (let x = 0; x < Wv; x++) I[(y + 1) * (Wv + 1) + x + 1] = f(y * Wv + x) + I[y * (Wv + 1) + x + 1] + I[(y + 1) * (Wv + 1) + x] - I[y * (Wv + 1) + x]; return I; };
  const IB = integ((q) => (ok[q] && bal[q] > 250 ? 0 : 1)), IS = integ((q) => isS[q]), box = (I, x, y, n2) => I[(y + n2) * (Wv + 1) + x + n2] - I[y * (Wv + 1) + x + n2] - I[(y + n2) * (Wv + 1) + x] + I[y * (Wv + 1) + x];
  const S = Math.round(Hv * 0.12), O = Math.round(S * 0.42), STEP = S - O; // от высоты «v»: ворс и пятна в масштабе «v»
  const org = []; for (let y = 0; y + S < Hv; y += 2) for (let x = 0; x + S < Wv; x += 2) if (!box(IB, x, y, S) && box(IS, x, y, S) < S * S * 0.03) org.push([x, y]);
  if (!org.length) throw new Error("pFromV: нет лоскутов без пятен");
  let st = seed >>> 0; const rnd = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; };
  const aL = new Float32Array(np), aA = new Float32Array(np), aB = new Float32Array(np), ws = new Float32Array(np);
  for (let gy = -O; gy < Hp; gy += STEP) for (let gx = -O; gx < Wp; gx += STEP) {
    let best = org[0], bc = Infinity;
    for (let c = 0; c < 120; c++) {
      const [ox, oy] = org[(rnd() * org.length) | 0]; let cost = 0, k = 0;
      for (let y = 0; y < S; y += 2) { const ty = gy + y; if (ty < 0 || ty >= Hp) continue; for (let x = 0; x < S; x += 2) { const tx = gx + x; if (tx < 0 || tx >= Wp) continue; const t = ty * Wp + tx; if (ws[t] > 0.05) { const q = (oy + y) * Wv + ox + x, w = ws[t]; cost += (aL[t] / w - vLn[q]) ** 2 + (aA[t] / w - vA[q]) ** 2 + (aB[t] / w - vB[q]) ** 2; k++; } } }
      cost = k ? cost / k : rnd(); if (cost < bc) { bc = cost; best = [ox, oy]; }
    }
    const [ox, oy] = best;
    for (let y = 0; y < S; y++) { const ty = gy + y; if (ty < 0 || ty >= Hp) continue; const wy = Math.min(1, (y + 1) / O, (S - y) / O);
      for (let x = 0; x < S; x++) { const tx = gx + x; if (tx < 0 || tx >= Wp) continue; const w = Math.min(wy, (x + 1) / O, (S - x) / O) ** 2 + 1e-6, t = ty * Wp + tx, q = (oy + y) * Wv + ox + x;
        aL[t] += vLn[q] * w; aA[t] += vA[q] * w; aB[t] += vB[q] * w; ws[t] += w; } }
  }
  for (let t = 0; t < np; t++) { const w = ws[t] || 1; aL[t] /= w; aA[t] /= w; aB[t] /= w; ws[t] = 1; }
  // 2) пятна. Целых пятен в «v» почти нет (узкие штрихи — пятна уходят за край), и одно повторённое пятно читалось бы печатным
  //    узором. Поэтому голубая пряжа — тоже лоскутами, из середины пятен «v»; форма — неровные овалы размера пятен «v»
  //    (r 10–13 % высоты — пятно почти во всю ширину штриха, как у «v», вытянуты до 1,35), плотность ~40 % как у «v»; граница идёт по рисунку волокон — голубое вплетено в жёлтое.
  const SS = Math.round(Hv * 0.07), OS = Math.round(SS * 0.42), STS = SS - OS;
  const orgS = []; for (let y = 0; y + SS < Hv; y += 2) for (let x = 0; x + SS < Wv; x += 2) if (!box(IB, x, y, SS) && box(IS, x, y, SS) > SS * SS * 0.93) orgS.push([x, y]);
  if (!orgS.length) throw new Error("pFromV: нет лоскутов внутри пятен");
  const bL = new Float32Array(np), bA = new Float32Array(np), bB = new Float32Array(np), bw = new Float32Array(np);
  for (let gy = -OS; gy < Hp; gy += STS) for (let gx = -OS; gx < Wp; gx += STS) {
    let best = orgS[0], bc = Infinity;
    for (let c = 0; c < 80; c++) {
      const [ox, oy] = orgS[(rnd() * orgS.length) | 0]; let cost = 0, kk = 0;
      for (let y = 0; y < SS; y += 2) { const ty = gy + y; if (ty < 0 || ty >= Hp) continue; for (let x = 0; x < SS; x += 2) { const tx = gx + x; if (tx < 0 || tx >= Wp) continue; const t = ty * Wp + tx; if (bw[t] > 0.05) { const q = (oy + y) * Wv + ox + x, w = bw[t]; cost += (bL[t] / w - vLn[q]) ** 2 + (bA[t] / w - vA[q]) ** 2 + (bB[t] / w - vB[q]) ** 2; kk++; } } }
      cost = kk ? cost / kk : rnd(); if (cost < bc) { bc = cost; best = [ox, oy]; }
    }
    const [ox, oy] = best;
    for (let y = 0; y < SS; y++) { const ty = gy + y; if (ty < 0 || ty >= Hp) continue; const wy = Math.min(1, (y + 1) / OS, (SS - y) / OS);
      for (let x = 0; x < SS; x++) { const tx = gx + x; if (tx < 0 || tx >= Wp) continue; const w = Math.min(wy, (x + 1) / OS, (SS - x) / OS) ** 2 + 1e-6, t = ty * Wp + tx, q = (oy + y) * Wv + ox + x;
        bL[t] += vLn[q] * w; bA[t] += vA[q] * w; bB[t] += vB[q] * w; bw[t] += w; } }
  }
  for (let t = 0; t < np; t++) { const w = bw[t] || 1; bL[t] /= w; bA[t] /= w; bB[t] /= w; }
  let interior = 0; const pa0 = new Uint8Array(np); for (let t = 0; t < np; t++) { pa0[t] = P.data[t * 4 + 3]; if (pa0[t] > 250) interior++; }
  const blobs = []; let cov = 0;
  // P_MASK=orig — рисунок пятен исходной «p» заказчика (заказчик 2026-12-03: «паттерн пятен как здесь» — вариант «Индиго и лимон»):
  // те же места и форма, что у её светлых пятен; классификация как в respotP(hue): светлота окрестности 10 px против середины
  // между светлотой меха и пятен, переход 0,07.
  const MK = new Float32Array(np); // доля пятна в пикселе (для перекраски P_COL)
  if (process.env.P_MASK === "orig") {
    const F0 = await meanLab(pPng, 320, 350, 0.3, 0.52), S0 = await meanLab(pPng, 320, 350, 0.62, 0.92), mid = (F0[0] + S0[0]) / 200;
    const lm = Buffer.alloc(np), Lp = new Float32Array(np);
    for (let t = 0; t < np; t++) { const i = t * 4; Lp[t] = rgb2lab(P.data[i], P.data[i + 1], P.data[i + 2])[0]; lm[t] = Math.round(Math.min(100, Math.max(0, Lp[t])) * 2.55 * P.data[i + 3] / 255); }
    const [ml, ma] = await Promise.all([blurRaw(lm, Wp, Hp, 10), blurRaw(Buffer.from(P.data.filter((_, i) => i % 4 === 3)), Wp, Hp, 10)]);
    // 1) класс по светлоте внутри буквы; 2) у самого контура кончики ворса светлые от контурного света — там класс берётся у соседей
    //    изнутри (нормированное размытие σ 6 px): у голубого пятна кромка голубая, у жёлтого меха — жёлтая, без каймы вдоль силуэта
    const raw0 = new Float32Array(np), E = new Float32Array(np), num = Buffer.alloc(np), den = Buffer.alloc(np);
    for (let t = 0; t < np; t++) {
      if (!ma[t]) continue;
      const lc = 0.55 * (ml[t] / ma[t]) + 0.45 * (Lp[t] / 100), z = Math.min(1, Math.max(0, (lc - mid + 0.035) / 0.07)), ee = Math.min(1, Math.max(0, (ma[t] / 255 - 0.6) / 0.25));
      raw0[t] = z * z * (3 - 2 * z); E[t] = ee * ee * (3 - 2 * ee); num[t] = Math.round(raw0[t] * E[t] * 255); den[t] = Math.round(E[t] * 255);
    }
    const [bn, bd] = await Promise.all([blurRaw(num, Wp, Hp, 6), blurRaw(den, Wp, Hp, 6)]);
    let covered = 0, interior = 0;
    for (let t = 0; t < np; t++) {
      if (!ma[t]) continue;
      const near = bd[t] > 3 ? bn[t] / bd[t] : raw0[t], m0 = E[t] * raw0[t] + (1 - E[t]) * near;
      const m = process.env.P_MASK_INV ? 1 - m0 : m0; // P_MASK_INV — цвета как в «Индиго и лимон»: голубая основа, жёлтые пятна
      if (P.data[t * 4 + 3] > 250) { interior++; if (m0 > 0.5) covered++; }
      MK[t] = m; if (m) { aL[t] += (bL[t] - aL[t]) * m; aA[t] += (bA[t] - aA[t]) * m; aB[t] += (bB[t] - aB[t]) * m; }
    }
    if (process.env.LOG) console.log("pFromV: пятна по рисунку исходной «p», покрытие", (covered / interior * 100).toFixed(0) + "%");
  } else {
  // площадь пятна внутри буквы (по сетке 4 px) — у края пятно частично за силуэтом, как у «v»
  const inside = (cx, cy, r) => { let c = 0; for (let y = cy - r; y <= cy + r; y += 4) for (let x = cx - r; x <= cx + r; x += 4) { if (x < 0 || y < 0 || x >= Wp || y >= Hp) continue; if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r && pa0[(y | 0) * Wp + (x | 0)] > 250) c += 16; } return c; };
  // P_SPOTS — не больше N пятен (заказчик 2026-12-03: «максимум 9–10»): ставятся равномерно — каждое следующее как можно дальше
  // от уже поставленных (из 3000 случайных точек внутри буквы).
  const MAXS = Number(process.env.P_SPOTS || 0);
  if (MAXS) {
    // центры — в глубине буквы (размытая прозрачность σ 6 % почти полная): у края пятно срезалось бы силуэтом, середина пустела бы
    const deep = await blurRaw(Buffer.from(pa0), Wp, Hp, Hv * 0.06);
    const cand = []; for (let i = 0; i < 3000; i++) { const cx = rnd() * Wp, cy = rnd() * Hp; if (deep[(cy | 0) * Wp + (cx | 0)] >= 235) cand.push([cx, cy]); }
    for (let k = 0; k < MAXS && cand.length; k++) {
      let bi = 0, bd = -1; for (let i = 0; i < cand.length; i++) { const d = blobs.length ? Math.min(...blobs.map((o) => Math.hypot(o.cx - cand[i][0], o.cy - cand[i][1]))) : rnd(); if (d > bd) { bd = d; bi = i; } }
      const [cx, cy] = cand.splice(bi, 1)[0], r = Hv * (0.115 + rnd() * 0.03);
      blobs.push({ cx, cy, r, e: 1 + rnd() * 0.35, ang: rnd() * Math.PI, f1: rnd() * 6.283, f2: rnd() * 6.283 });
    }
    cov = Infinity;
  }
  for (let tries = 0; tries < 30000 && cov < interior * 0.36; tries++) {
    const cx = rnd() * Wp, cy = rnd() * Hp; if (pa0[(cy | 0) * Wp + (cx | 0)] < 250) continue;
    const r = Hv * (0.1 + rnd() * 0.03); if (blobs.some((o) => Math.hypot(o.cx - cx, o.cy - cy) < (o.r + r) * 0.96)) continue;
    blobs.push({ cx, cy, r, e: 1 + rnd() * 0.35, ang: rnd() * Math.PI, f1: rnd() * 6.283, f2: rnd() * 6.283 });
    cov += inside(cx, cy, r * 0.85);
  }
  // мелкий рисунок волокон (основа минус её окрестность 2,5 px) — им «рвётся» граница пятна
  const fineB = Buffer.alloc(np); for (let t = 0; t < np; t++) fineB[t] = Math.round(Math.max(0, Math.min(100, aL[t])) * 2.55);
  const fineS = await blurRaw(fineB, Wp, Hp, 2.5);
  let covered = 0;
  for (let t = 0; t < np; t++) {
    const x = t % Wp, y = (t / Wp) | 0; let f = -1;
    for (const b of blobs) { const dx = x - b.cx, dy = y - b.cy; if (Math.abs(dx) > b.r * 1.6 || Math.abs(dy) > b.r * 1.6) continue;
      const ca = Math.cos(b.ang), sa = Math.sin(b.ang), u = dx * ca + dy * sa, v2 = (dy * ca - dx * sa) * b.e, th = Math.atan2(v2, u);
      f = Math.max(f, 1 - Math.hypot(u, v2) / (b.r * (1 + 0.12 * Math.sin(2 * th + b.f1) + 0.07 * Math.sin(3 * th + b.f2)))); }
    if (f < -0.4) continue;
    // граница по волокнам: каждый волосок почти целиком жёлтый или голубой (смесь в одном пикселе давала серую кайму)
    const z = Math.min(1, Math.max(0, (f + 0.3 * ((aL[t] - fineS[t] / 2.55) / 8) + 0.12) / 0.22)), m = z * z * (3 - 2 * z);
    if (!m) continue; aL[t] += (bL[t] - aL[t]) * m; aA[t] += (bA[t] - aA[t]) * m; aB[t] += (bB[t] - aB[t]) * m; if (m > 0.5 && pa0[t] > 250) covered++;
  }
  const placed = blobs, full = orgS, org2 = org;
  if (process.env.LOG) console.log("pFromV: лоскутов основы", org2.length, "лоскутов пятен", full.length, "пятен", placed.length, "покрытие", (covered / interior * 100).toFixed(0) + "%");
  }
  // объём «p»: её собственная крупная светлота (с учётом прозрачности)
  const pl = Buffer.alloc(np), pa = Buffer.alloc(np); for (let t = 0; t < np; t++) { const i = t * 4; pa[t] = P.data[i + 3]; pl[t] = Math.round(Math.max(0, Math.min(100, rgb2lab(P.data[i], P.data[i + 1], P.data[i + 2])[0])) * 2.55 * pa[t] / 255); }
  const [bpl, bpa] = await Promise.all([blurRaw(pl, Wp, Hp, Hp * 0.12), blurRaw(pa, Wp, Hp, Hp * 0.12)]);
  let fm = 0, fc = 0; for (let t = 0; t < np; t++) if (pa[t] > 250 && bpa[t]) { fm += bpl[t] / bpa[t]; fc++; } fm /= fc;
  // P_COL="#мех,#пятна" — только оттенок готовой «p» (заказчик 2026-12-03: мех #E7C74B, пятна #7A9BF1): светлота и рисунок пряжи
  // не меняются, цвет зоны — по hueOnly (средний цвет зоны → целевой, отклонение пикселя поворачивается вместе с ним)
  if (process.env.P_COL) {
    const [T0, T1] = process.env.P_COL.split(",").map((h) => rgb2lab(...[1, 3, 5].map((i) => parseInt(h.trim().slice(i, i + 2), 16))));
    const S0 = [0, 0, 0], S1 = [0, 0, 0]; let n0 = 0, n1 = 0;
    for (let t = 0; t < np; t++) { if (P.data[t * 4 + 3] < 250) continue; if (MK[t] < 0.1) { S0[0] += aL[t]; S0[1] += aA[t]; S0[2] += aB[t]; n0++; } else if (MK[t] > 0.9) { S1[0] += aL[t]; S1[1] += aA[t]; S1[2] += aB[t]; n1++; } }
    for (let k = 0; k < 3; k++) { S0[k] /= n0; S1[k] /= n1; }
    for (let t = 0; t < np; t++) { const c = hueOnly([aL[t], aA[t], aB[t]], MK[t], S0, S1, T0, T1); aA[t] = c[1]; aB[t] = c[2]; }
    if (process.env.LOG) console.log("P_COL: мех", S0.map((v2) => v2.toFixed(0)).join(","), "→", T0.map((v2) => v2.toFixed(0)).join(","), "· пятна", S1.map((v2) => v2.toFixed(0)).join(","), "→", T1.map((v2) => v2.toFixed(0)).join(","));
  }
  const out = Buffer.from(P.data);
  for (let t = 0; t < np; t++) { if (!pa[t]) continue; const vol = bpa[t] ? (bpl[t] / bpa[t] - fm) * 100 * VOL_K : 0;
    [out[t * 4], out[t * 4 + 1], out[t * 4 + 2]] = lab2rgb(aL[t] + vol, aA[t], aB[t]); }
  return sharp(out, { raw: P.info }).png().toBuffer();
}
const VOL_K = Number(process.env.P_VOL ?? 1.3);
async function blobP(buf, fur, spot, seed = 23, aPng = null) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, Hh = info.height, n = W * Hh, raw1 = { width: W, height: Hh, channels: 1 };
  const L = new Float32Array(n), al = Buffer.alloc(n), la = Buffer.alloc(n);
  for (let p = 0; p < n; p++) { L[p] = rgb2lab(data[p * 4], data[p * 4 + 1], data[p * 4 + 2])[0]; al[p] = data[p * 4 + 3]; la[p] = Math.round(Math.max(0, Math.min(100, L[p])) * 2.55 * al[p] / 255); }
  const blur = (b, sg) => sharp(b, { raw: raw1 }).blur(sg).extractChannel(0).raw().toBuffer();
  const [l0, a0, l1, a1, l2, a2] = await Promise.all([[la, 2.5], [al, 2.5], [la, Hh * 0.07], [al, Hh * 0.07], [la, Hh * 0.2], [al, Hh * 0.2]].map(([b, sg]) => blur(b, sg)));
  const nb = (l, a, p) => (a[p] ? (l[p] / a[p]) * 100 : 0); // светлота, размытая с учётом прозрачности
  const Q = aPng ? await quiltFromA(aPng, W, Hh) : null, ae = aPng ? await blur(al, Hh * 0.012) : null;
  const Ln = new Float32Array(n), T = new Float32Array(n); let sum = 0, cnt = 0;
  // где у исходной «p» были светлые пучки, их яркие волоски приглушаем (иначе остаются белёсые следы — тот же третий тон)
  for (let p = 0; p < n; p++) if (al[p]) {
    // Три масштаба светлоты: волоски (L − σ2,5) — пушистость, возвращаем целиком (заказчик 2026-12-02: «верни пушистость на p»);
    // пучки и полосы исходника (σ2,5 − σ7 %) — лишний тон, почти убираем; объём буквы (σ20 %) — оставляем.
    const f0 = nb(l0, a0, p), b1 = nb(l1, a1, p), b2 = nb(l2, a2, p), tuft = Math.min(1, Math.max(0, (b1 - b2) / 5));
    const fine = L[p] - f0, mid = (f0 - b1) * 0.2 * (1 - tuft);
    const own = (fine > 0 ? 13 * Math.tanh(fine * 1.3 / 13) : 15 * Math.tanh(fine * 1.3 / 15)) + mid;
    const e = Q ? Math.min(1, Math.max(0, (ae[p] / 255 - 0.82) / 0.15)) : 0, ei = e * e * (3 - 2 * e);
    T[p] = Q ? ei * Q[p] + (1 - ei) * own : own;
    Ln[p] = T[p] + b2; if (al[p] > 200) { sum += Ln[p]; cnt++; }
  }
  const mean = sum / cnt;
  // разброс светлоты — как у «v» (σ ≈ 8): у «p» он ±12–14, лишние светлые и тёмные места читаются как ещё один тон
  let vs = 0; for (let p = 0; p < n; p++) if (al[p] > 200) vs += (Ln[p] - mean) ** 2;
  const kL = Math.min(1, 8 / Math.sqrt(vs / cnt));
  let st = seed >>> 0; const rnd = () => { st = (st * 1664525 + 1013904223) >>> 0; return st / 4294967296; };
  const blobs = [];
  for (let i = 0; i < 6000; i++) {
    const x = rnd() * W, y = rnd() * Hh; if (al[(y | 0) * W + (x | 0)] < 220) continue;
    const r = Hh * (0.1 + rnd() * 0.05);
    if (blobs.some((b) => Math.hypot(b.x - x, b.y - y) < (b.r + r) * 1.18)) continue;
    blobs.push({ x, y, r, f1: rnd() * 6.283, f2: rnd() * 6.283, e: 1.15 + rnd() * 0.45, ang: rnd() * Math.PI });
  }
  const out = Buffer.from(data); let cov = 0;
  for (let p = 0; p < n; p++) {
    if (!al[p]) continue;
    const x = p % W, y = (p / W) | 0; let f = -1;
    // неровный овал (вытянут до 1,35, повёрнут), край — волнистый и пушистый: рисунок ворса сдвигает границу
    for (const b of blobs) {
      const dx = x - b.x, dy = y - b.y; if (Math.abs(dx) > b.r * 1.7 || Math.abs(dy) > b.r * 1.7) continue;
      const ca = Math.cos(b.ang), sa = Math.sin(b.ang), u = dx * ca + dy * sa, v = (dy * ca - dx * sa) * b.e, th = Math.atan2(v, u);
      f = Math.max(f, 1 - Math.hypot(u, v) / (b.r * (1 + 0.12 * Math.sin(2 * th + b.f1) + 0.07 * Math.sin(3 * th + b.f2))));
    }
    const z = Math.min(1, Math.max(0, (f + 0.07 * (T[p] / 8) + 0.14) / 0.34)), m = z * z * (3 - 2 * z);
    if (al[p] > 200) cov += m;
    const dl = (Ln[p] - mean) * kL, c = 1 - dl * 0.004;
    [out[p * 4], out[p * 4 + 1], out[p * 4 + 2]] = lab2rgb(dl + fur[0] + m * (spot[0] - fur[0]), c * (fur[1] + m * (spot[1] - fur[1])), c * (fur[2] + m * (spot[2] - fur[2])));
  }
  if (process.env.LOG) console.log("пятна «p»:", blobs.length, "покрытие", (cov / cnt * 100).toFixed(1) + "%", "kL", kL.toFixed(2));
  return sharp(out, { raw: info }).png().toBuffer();
}
const YELLOW = { from: PV, box: { left: 873, top: 26, width: 871, height: 853 }, h: [30, 60] }, LILAC = { from: A, h: [255, 295] }, TEAL = { from: A, h: [165, 200] }, PINK = { from: PV, box: { left: 106, top: 26, width: 767, height: 853 }, h: [328, 337] };
const refLab = async (r) => meanLab(r.box ? await sharp(r.from).extract(r.box).png().toBuffer() : r.from, ...r.h);
const V_TONES = { pink: [338, 0.62, 0.04], lilac: [268, 0.5, 0.02], rose: [350, 0.5, 0.08],
  // розовая «v» (2026-11-19, «в сторону розового, гармонично»): мех — розовый пятен «p», пятна — сиреневые (как пятна «A») или бирюзовые (как мех «A»)
  pinkLilac: [334, 0.6, 0.14, [276, 0.75, 0.04]], pinkTeal: [334, 0.6, 0.14, [186, 0.9, 0]], pinkBlue: [334, 0.6, 0.14],
  // жёлтая «v» (2026-11-29, «вместо синего — в сторону фиолетового или розового»): мех исходный, меняются только пятна
  // жёлтая «v» (2026-11-29): мех исходный, пятна — в цвет пятен «A» (сиреневые) или светлых пятен «p» (розовые); [буква-образец, тон от, до]
  original: null, // исходная жёлтая с голубыми пятнами (палитра заказчика; вернули 2026-11-30)
  yellowLilac: { spot: LILAC }, yellowPink: { spot: PINK },
  // 2026-11-29, второй круг: «v» розовая или фиолетовая, пятна — бирюзовые, как мех «A»
  pinkTealA: { fur: PINK, spot: TEAL, k: 0.45 }, purpleTealA: { fur: LILAC, spot: TEAL, k: 0.45 } };
const vTone = process.env.V_TONE ?? "yellowLilac"; // 2026-11-29: жёлтая с сиреневыми пятнами (фиолетовую делали по ошибке — правка была про «p»)
const vt = V_TONES[vTone], v1 = await sharp(v0.data).resize({ height: vH }).png().toBuffer();
// «светлота → (a, b)» жёлтого меха исходной «v»: как реальный жёлтый мех темнеет (в оранжевый) — для жёлтой «p»
const V_LUT = await (async () => {
  const { data } = await sharp(v0.data).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const sa = new Float64Array(101), sb = new Float64Array(101), n = new Float64Array(101);
  for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 240) continue; const [h] = rgb2hsl(data[i], data[i + 1], data[i + 2]); if (h < 25 || h > 70) continue; const [L, A2, B2] = rgb2lab(data[i], data[i + 1], data[i + 2]); const q = Math.round(L); if (q < 0 || q > 100) continue; sa[q] += A2; sb[q] += B2; n[q]++; }
  const lut = []; for (let q = 0; q <= 100; q++) { let A3 = 0, B3 = 0, N = 0; for (let d = -3; d <= 3; d++) { const r = q + d; if (r >= 0 && r <= 100) { A3 += sa[r]; B3 += sb[r]; N += n[r]; } } lut.push(N > 30 ? [A3 / N, B3 / N] : null); }
  const first = lut.findIndex(Boolean), last = lut.length - 1 - [...lut].reverse().findIndex(Boolean);
  for (let q = 0; q <= 100; q++) if (!lut[q]) lut[q] = lut[q < first ? first : last];
  return lut;
})();
const v = V_HUE ? await respotV(v1, await meanLab(v1, 30, 60), await meanLab(v1, 180, 215), lchToLab(V_HUE.spot), lchToLab(V_HUE.fur), 1, [1, 2], true)
  : V_LAB ? await respotV(v1, await meanLab(v1, 30, 60), await meanLab(v1, 180, 215), V_LAB.spot, V_LAB.fur, V_LAB.k ?? 0.45)
  : !vt ? { data: v1 } : Array.isArray(vt) ? await recolorV(v1, vt[0], vt[1], vt[2], vt[3] ?? null)
  : await respotV(v1, await meanLab(v1, 30, 60), await meanLab(v1, 180, 215), await refLab(vt.spot), vt.fur ? await refLab(vt.fur) : undefined, vt.k);
const pad = Math.round(H * 0.06), gap = Math.round(H * COUNTER * GAP);

// Профиль края: для каждой строки холста — крайний левый и правый непрозрачный пиксель (с ворсом: альфа > 40).
async function edges(buf, top) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const L = new Map(), R = new Map();
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * 4 + 3] <= 40) continue;
    if (!L.has(y + top)) L.set(y + top, x);
    R.set(y + top, x);
  }
  return { L, R, w: info.width };
}
// Сдвиг правой буквы от левой, чтобы в самом близком месте между ними было ровно gap.
const offset = (left, right, g) => Math.max(...[...left.R].filter(([y]) => right.L.has(y)).map(([y, xr]) => xr - right.L.get(y))) + 1 + g;

for (const [name, pal] of Object.entries(PALETTES)) {
  const p1 = await sharp(p0.data).resize({ height: pH }).png().toBuffer();
  // У «p» мех тёмно-розовый, пятна светло-розовые — опорные цвета берём по светлоте; перекраска та же, что у «v», но доля пятна — по L, a, b.
  const pc = !pal ? p1 : pal.fromV ? await pFromV(p1, v1) : pal.hue ? await respotP(p1, await meanLab(p1, 320, 350, 0.3, 0.52), await meanLab(p1, 320, 350, 0.62, 0.92), lchToLab(pal.hue.spot), lchToLab(pal.hue.fur), 1, 0.66, 0.8, 0.6, true, pal.hue.spot[2], pal.hue.fur[2], pal.hue.soft, pal.hue.lut === "v" ? V_LUT : null, pal.hue.hair, pal.hue.vol, pal.hue.spotHair)
    : pal.base ? await recolor(p1, pal.base, pal.spot, pal.cut) : pal.blobs ? await blobP(p1, pal.furLab, pal.spotLab, 23, a.data)
    : await (async () => {
      const F0 = await meanLab(p1, 320, 350, 0.3, 0.52), S0 = await meanLab(p1, 320, 350, 0.62, 0.92), REF = { LILAC, TEAL, PINK, YELLOW };
      // furLab / spotLab — цвет меха и пятен в Lab напрямую (для спокойных тонов, которых нет у соседних букв)
      const F1 = pal.furLab ?? (pal.fur ? (await refLab(REF[pal.fur])).map((c, j) => c + (pal.shift?.[j] ?? 0)) : undefined);
      const T = pal.spotLab ?? (pal.spot ? (await refLab(REF[pal.spot])).map((c, j) => c + (pal.spotShift?.[j] ?? 0)) : S0);
      return respotP(p1, F0, S0, T, F1, pal.k,
      Number(process.env.P_Q0 ?? 0.66), Number(process.env.P_Q1 ?? 0.8));
    })();
  if (ORIG) {
    const k = H / 879, [mp, mv] = await Promise.all([sharp(pc).metadata(), sharp(v.data).metadata()]);
    const left = { p: Math.round(268 * k - mp.width / 2), a: Math.round(1002.5 * k - a.info.width / 2), v: Math.round(1780.5 * k - mv.width / 2) };
    const x0 = Math.min(left.p, left.a, left.v), W = Math.max(left.p + mp.width, left.a + a.info.width, left.v + mv.width) - x0 + pad * 2, HH = H + pad * 2;
    const out = await sharp({ create: { width: W, height: HH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([
      { input: pc, left: pad + left.p - x0, top: pad + H - mp.height },
      { input: a.data, left: pad + left.a - x0, top: pad },
      { input: v.data, left: pad + left.v - x0, top: pad + H - mv.height },
    ]).png({ compressionLevel: 9 }).toBuffer();
    await sharp(out).webp({ lossless: true, effort: 6 }).toFile(`${OUT}pAv-logo-${name}.webp`);
    console.log(name, "orig", W + "x" + HH);
    continue;
  }
  const tops = { p: xTop, a: 0, v: xTop + Math.round(H * 0.02) };
  const [eP, eA, eV] = await Promise.all([edges(pc, tops.p), edges(a.data, tops.a), edges(v.data, tops.v)]);
  // У A и v долго идут параллельные диагонали — промежуток кажется теснее, чем у p и A с одной точкой сближения: даём на 30% больше.
  const xA = offset(eP, eA, gap), xV = xA + offset(eA, eV, Math.round(gap * 1.3));
  const W = xV + eV.w + pad * 2, HH = xTop + pH + pad * 2;
  const out = await sharp({ create: { width: W, height: HH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([
      { input: pc, left: pad, top: pad + tops.p },
      { input: a.data, left: pad + xA, top: pad + tops.a },
      { input: v.data, left: pad + xV, top: pad + tops.v },
    ]).png({ compressionLevel: 9 }).toBuffer();
  await sharp(out).webp({ lossless: true, effort: 6 }).toFile(`${OUT}pAv-logo-${name}.webp`);
  // Для шапки сайта — без полей, 180 px по высоте (с запасом на 3x). Пробные сборки в свою папку сайт не трогают.
  if (OUT === dir) await sharp(out).trim({ threshold: 10 }).resize({ height: 180 }).webp({ lossless: true, effort: 6 }).toFile("/home/coder/novi/project/gluhonemye/public/logo/pav.webp");
  console.log(name, W + "x" + HH, "промежуток", gap, "px");
}

