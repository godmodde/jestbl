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
const pH = Math.round((H * X) / 0.73); // у p округлая часть — верхние 73%: она встаёт в строчные, хвостик уходит под строку
const vH = Math.round(H * X);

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
  violetPlum: { fur: "LILAC", shift: [-6, 14, 4], spot: "PINK", spotShift: [0, 8, -6], k: 0.4 } };
const PALETTES = { [pTone]: P_TONES[pTone] };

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
async function respotV(buf, Y, B, T, F = Y, k = 1, dims = [1, 2]) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const len = dims.reduce((acc, j) => acc + (B[j] - Y[j]) ** 2, 0);
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const [L, a, b] = rgb2lab(data[i], data[i + 1], data[i + 2]);
    const px = [L, a, b], t = Math.min(1, Math.max(0, dims.reduce((acc, j) => acc + (px[j] - Y[j]) * (B[j] - Y[j]), 0) / len));
    const out = [0, 1, 2].map((j) => {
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
async function respotP(buf, F0, S0, T, F1 = F0, k = 0.5, q0 = 0.66, q1 = 0.8, g = Number(process.env.P_G ?? 0.6)) {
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
  const lo = inside[Math.floor(inside.length * q0)], hi = inside[Math.floor(inside.length * q1)];
  for (let p = 0; p < n; p++) {
    if (Number.isNaN(D[p])) continue;
    // У края силуэта кончики ворса светлые от контурного света — там пятна гасим (по размытой прозрачности).
    const x = Math.min(1, Math.max(0, (D[p] - lo) / (hi - lo))), e = Math.min(1, Math.max(0, (a1[p] / 255 - 0.72) / 0.24));
    const t = x * x * (3 - 2 * x) * e * e * (3 - 2 * e);
    const out = [0, 1, 2].map((j) => F1[j] + t * (T[j] - F1[j]) + (lab[p * 3 + j] - (F0[j] + t * (S0[j] - F0[j]))) * (j ? k : 1));
    [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]] = lab2rgb(...out);
  }
  return sharp(data, { raw: info }).png().toBuffer();
}
const LILAC = { from: A, h: [255, 295] }, TEAL = { from: A, h: [165, 200] }, PINK = { from: PV, box: { left: 106, top: 26, width: 767, height: 853 }, h: [328, 337] };
const refLab = async (r) => meanLab(r.box ? await sharp(r.from).extract(r.box).png().toBuffer() : r.from, ...r.h);
const V_TONES = { pink: [338, 0.62, 0.04], lilac: [268, 0.5, 0.02], rose: [350, 0.5, 0.08],
  // розовая «v» (2026-11-19, «в сторону розового, гармонично»): мех — розовый пятен «p», пятна — сиреневые (как пятна «A») или бирюзовые (как мех «A»)
  pinkLilac: [334, 0.6, 0.14, [276, 0.75, 0.04]], pinkTeal: [334, 0.6, 0.14, [186, 0.9, 0]], pinkBlue: [334, 0.6, 0.14],
  // жёлтая «v» (2026-11-29, «вместо синего — в сторону фиолетового или розового»): мех исходный, меняются только пятна
  // жёлтая «v» (2026-11-29): мех исходный, пятна — в цвет пятен «A» (сиреневые) или светлых пятен «p» (розовые); [буква-образец, тон от, до]
  yellowLilac: { spot: LILAC }, yellowPink: { spot: PINK },
  // 2026-11-29, второй круг: «v» розовая или фиолетовая, пятна — бирюзовые, как мех «A»
  pinkTealA: { fur: PINK, spot: TEAL, k: 0.45 }, purpleTealA: { fur: LILAC, spot: TEAL, k: 0.45 } };
const vTone = process.env.V_TONE ?? "yellowLilac"; // 2026-11-29: жёлтая с сиреневыми пятнами (фиолетовую делали по ошибке — правка была про «p»)
const vt = V_TONES[vTone], v1 = await sharp(v0.data).resize({ height: vH }).png().toBuffer();
const v = Array.isArray(vt) ? await recolorV(v1, vt[0], vt[1], vt[2], vt[3] ?? null)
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
  const pc = !pal ? p1 : pal.base ? await recolor(p1, pal.base, pal.spot, pal.cut)
    : await (async () => {
      const F0 = await meanLab(p1, 320, 350, 0.3, 0.52), S0 = await meanLab(p1, 320, 350, 0.62, 0.92), REF = { LILAC, TEAL, PINK };
      const F1 = pal.fur ? (await refLab(REF[pal.fur])).map((c, j) => c + (pal.shift?.[j] ?? 0)) : undefined;
      const T = pal.spot ? (await refLab(REF[pal.spot])).map((c, j) => c + (pal.spotShift?.[j] ?? 0)) : S0;
      return respotP(p1, F0, S0, T, F1, pal.k,
      Number(process.env.P_Q0 ?? 0.66), Number(process.env.P_Q1 ?? 0.8));
    })();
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

