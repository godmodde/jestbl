// Логотип pAv буквами пушистого шрифта заказчика Fluffy Pink Caps (заказчик 2026-11-30, демо, на сайт не ставится).
// В шрифте только кириллица: «p» — «Р», «A» — «А», «v» — перевёрнутая «А» без перекладины (латинской v в шрифте нет).
// Мех шрифта розовый однотонный: светлота (ворс, тени) берётся из шрифта, цвет — тона букв логотипа; пятна — по маскам
// пятен прежних букв заказчика (logo/*.webp), растянутым на рамку буквы шрифта. Раскладка — как у design/logo-pav.mjs.
// Запуск: node design/logo-pav-font.mjs <папка вывода/> [pink|violet] (нужны python3 + fontTools для чтения шрифта)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";

const ROOT = "/home/coder/novi/project/gluhonemye/";
const OUT = process.argv[2] ?? os.tmpdir() + "/";
const P = process.argv[3] ?? "violet";
const A_SRC = ROOT + "logo/Пушистая буква A с рожками.webp", PV_SRC = ROOT + "logo/Пушистые буквы «p» и «v».webp";
const BOX = { a: { left: 424, top: 8, width: 933, height: 879 }, p: { left: 106, top: 26, width: 767, height: 853 }, v: { left: 873, top: 26, width: 871, height: 853 } };

// Буквы шрифта — PNG из таблицы sbix (440 ppem), достаём через fontTools.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pav-font-"));
execFileSync("python3", ["-I", "-c", `
import sys
from fontTools.ttLib import TTFont
f = TTFont(sys.argv[1]); cmap = f.getBestCmap(); st = f["sbix"].strikes[max(f["sbix"].strikes)]
for ch in "РА": open(sys.argv[2] + "/%04x.png" % ord(ch), "wb").write(st.glyphs[cmap[ord(ch)]].imageData)
`, ROOT + "public/fonts/FluffyPinkCaps-Regular.woff2", tmp]);
const glyph = (cp) => sharp(`${tmp}/${cp}.png`).trim({ threshold: 10 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

// Цвет: Lab (sRGB, D65).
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
function hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }

// Исходные буквы заказчика: средние цвета и маска пятен (по тону, кроме «p» — там пятна светлые, по светлоте).
async function source(file, box, spotTest) {
  const { data, info } = await sharp(file).extract(box).png().toBuffer().then((b) => sharp(b).trim({ threshold: 10 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
  const n = info.width * info.height, mask = Buffer.alloc(n);
  for (let p = 0; p < n; p++) { const i = p * 4; if (data[i + 3] > 200 && spotTest(...hsl(data[i], data[i + 1], data[i + 2]))) mask[p] = 255; }
  // Сглаживаем: отдельные ворсинки уходят, остаются пятна с мягким краем.
  const soft = await sharp(mask, { raw: { width: info.width, height: info.height, channels: 1 } }).blur(info.height * 0.012).extractChannel(0).raw().toBuffer();
  return { data, info, mask: soft };
}
const mean = (src, test) => { const s = [0, 0, 0]; let n = 0; const { data } = src; for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 200) continue; const [h, sat, l] = hsl(data[i], data[i + 1], data[i + 2]); if (!test(h, sat, l)) continue; rgb2lab(data[i], data[i + 1], data[i + 2]).forEach((c, k) => (s[k] += c)); n++; } return s.map((c) => c / n); };
const add = (c, d) => c.map((x, k) => x + d[k]);

const srcA = await source(A_SRC, BOX.a, (h, s) => s > 0.35 && h >= 255 && h <= 295);
const srcV = await source(PV_SRC, BOX.v, (h, s) => s > 0.35 && h >= 175 && h <= 220);
const srcP = await source(PV_SRC, BOX.p, (h, s, l) => h >= 320 && h <= 350 && l > 0.64);
const TEAL = mean(srcA, (h, s) => s > 0.45 && h >= 165 && h <= 200), LILAC = mean(srcA, (h, s) => s > 0.45 && h >= 255 && h <= 295);
const YELLOW = mean(srcV, (h, s) => s > 0.45 && h >= 30 && h <= 60), PINK = mean(srcP, (h, s) => s > 0.45 && h >= 328 && h <= 337);
const P_FUR = { violet: add(LILAC, [-9, 4, -2]), pink: add(PINK, [-10, -2, -4]) }[P]; // как violetDeep / pinkTeal в logo-pav.mjs

// Буква шрифта → цвет: светлота шрифта (относительно средней) + тон меха или пятна по маске; край пятна пушистый (рисунок ворса).
async function paint(g, src, fur, spot) {
  const { data, info } = g, n = info.width * info.height;
  const m = await sharp(src.mask, { raw: { width: src.info.width, height: src.info.height, channels: 1 } }).resize(info.width, info.height, { fit: "fill" }).extractChannel(0).raw().toBuffer();
  const L = new Float32Array(n); let sum = 0, cnt = 0;
  for (let p = 0; p < n; p++) { const i = p * 4; L[p] = rgb2lab(data[i], data[i + 1], data[i + 2])[0]; if (data[i + 3] > 200) { sum += L[p]; cnt++; } }
  const Lm = sum / cnt;
  const raw1 = { width: info.width, height: info.height, channels: 1 }, al = Buffer.alloc(n), la = Buffer.alloc(n);
  for (let p = 0; p < n; p++) { al[p] = data[p * 4 + 3]; la[p] = Math.round(Math.max(0, Math.min(100, L[p])) * 2.55 * al[p] / 255); }
  const [bl, ba] = await Promise.all([la, al].map((b) => sharp(b, { raw: raw1 }).blur(4).extractChannel(0).raw().toBuffer()));
  const out = Buffer.from(data);
  for (let p = 0; p < n; p++) {
    const i = p * 4; if (!data[i + 3]) continue;
    const x = Math.min(1, Math.max(0, (m[p] / 255 - 0.2) / 0.55 + (ba[p] > 200 && al[p] > 230 ? (L[p] - bl[p] / ba[p] * 100) / 16 : 0))), t = x * x * (3 - 2 * x);
    const base = fur.map((c, k) => c + t * (spot[k] - c));
    [out[i], out[i + 1], out[i + 2]] = lab2rgb(base[0] + (L[p] - Lm), base[1], base[2]);
  }
  return { data: out, info };
}

// «v»: «А» вверх ногами, перекладину вырезаем — между внутренними краями ног, по строкам, где просвета нет, края интерполируем.
async function vFromA(g) {
  const { data, info } = g, W = info.width, H = info.height, out = Buffer.from(data), A = (x, y) => data[(y * W + x) * 4 + 3];
  const flip = Buffer.alloc(data.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) data.copy(flip, ((H - 1 - y) * W + (W - 1 - x)) * 4, (y * W + x) * 4, (y * W + x) * 4 + 4);
  flip.copy(out); flip.copy(data);
  // Внутренние края ног там, где между ними просвет (верх перевёрнутой «А»), продолжаем прямыми вниз до встречи — выемка «V».
  const cx = W >> 1, gap = [];
  for (let y = 0; y < H; y++) { if (A(cx, y) > 128) { gap.push(null); continue; } let l = cx, r = cx; while (l > 0 && A(l - 1, y) <= 128) l--; while (r < W - 1 && A(r + 1, y) <= 128) r++; gap.push(l > 0 && r < W - 1 ? [l, r] : null); }
  const open = []; for (let y = 0; y < H && (gap[y] || !open.length); y++) if (gap[y]) open.push(y);
  // Вершина выемки — на 60 % высоты, по центру (до низа — «v» распадается на две ноги); просвет «А» ниже закроется следующим шагом.
  const y1 = open[Math.floor(open.length * 0.75)], yApex = Math.round(H * 0.6), xApex = (gap[y1][0] + gap[y1][1]) / 2;
  for (let y = y1 + 1; y <= yApex; y++) {
    const t = (y - y1) / (yApex - y1), l = gap[y1][0] + t * (xApex - gap[y1][0]), r = gap[y1][1] + t * (xApex - gap[y1][1]);
    for (let x = Math.floor(l) - 3; x <= Math.ceil(r) + 3; x++) { if (x < 0 || x >= W) continue; const e = Math.min(x - l, r - x); out[(y * W + x) * 4 + 3] = Math.round(out[(y * W + x) * 4 + 3] * Math.max(0, Math.min(1, 0.5 - e / 3))); }
  }
  // Остатки просвета «А» ниже вершины выемки — закрываем: тот же мех, что вокруг (среднее по соседям).
  const free = new Uint8Array(W * H), st = [];
  for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
  while (st.length) { const q = st.pop(); if (free[q] || out[q * 4 + 3] > 128) continue; free[q] = 1; const x = q % W; if (x > 0) st.push(q - 1); if (x < W - 1) st.push(q + 1); if (q >= W) st.push(q - W); if (q < W * (H - 1)) st.push(q + W); }
  for (let pass = 0; pass < 60; pass++) { let changed = 0; const snap = Buffer.from(out);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const q = y * W + x, k = q * 4; if (free[q] || snap[k + 3] > 128) continue;
      const nb = [q - 1, q + 1, q - W, q + W].filter((r) => snap[r * 4 + 3] > 128); if (!nb.length) continue;
      for (let c = 0; c < 3; c++) out[k + c] = Math.round(nb.reduce((s2, r) => s2 + snap[r * 4 + c], 0) / nb.length);
      out[k + 3] = 255; changed++;
    } if (!changed) break; }
  return sharp(out, { raw: info }).trim({ threshold: 10 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

const [gP, gA] = await Promise.all([glyph("0420"), glyph("0410")]);
const gV = await vFromA(await glyph("0410"));
const pA = await paint(gA, srcA, TEAL, LILAC);
const pP = await paint(gP, srcP, P_FUR, TEAL);
const pV = await paint(gV, srcV, YELLOW, LILAC);

// Раскладка: высоты и промежутки — как в logo-pav.mjs (строчные 62 % высоты A, хвостик «p» под строкой).
const png = (x) => sharp(x.data, { raw: x.info }).png().toBuffer();
const H = pA.info.height, xTop = Math.round(H * 0.38);
const pH = Math.round((H * 0.62) / 0.6), vH = Math.round(H * 0.62); // у «Р» шрифта чаша — верхние ~60 %
const [bP, bV, bA] = await Promise.all([png(pP).then((b) => sharp(b).resize({ height: pH }).png().toBuffer()), png(pV).then((b) => sharp(b).resize({ height: vH }).png().toBuffer()), png(pA)]);
async function edges(buf, top) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const L = new Map(), R = new Map();
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) { if (data[(y * info.width + x) * 4 + 3] <= 40) continue; if (!L.has(y + top)) L.set(y + top, x); R.set(y + top, x); }
  return { L, R, w: info.width };
}
const offset = (l, r, g2) => Math.max(...[...l.R].filter(([y]) => r.L.has(y)).map(([y, xr]) => xr - r.L.get(y))) + 1 + g2;
const tops = { p: xTop, a: 0, v: xTop + Math.round(H * 0.02) }, gap = Math.round(H * 0.125 * 0.55), pad = Math.round(H * 0.06);
const [eP, eA, eV] = await Promise.all([edges(bP, tops.p), edges(bA, tops.a), edges(bV, tops.v)]);
const xA = offset(eP, eA, gap), xV = xA + offset(eA, eV, Math.round(gap * 1.3));
const W = xV + eV.w + pad * 2, HH = Math.max(xTop + pH, H) + pad * 2;
const file = `${OUT}pAv-logo-font-${P}.png`;
await sharp({ create: { width: W, height: HH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([{ input: bP, left: pad, top: pad + tops.p }, { input: bA, left: pad + xA, top: pad + tops.a }, { input: bV, left: pad + xV, top: pad + tops.v }])
  .png({ compressionLevel: 9 }).toFile(file);
fs.rmSync(tmp, { recursive: true });
console.log(file, W + "x" + HH);
