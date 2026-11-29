// Картинки детских игр для «Цифр» и «Цветов» (2026-11-19) → public/pictures/cifra-N.webp, cvet-<slug>.webp (256 px, прозрачный фон).
// Цифры — пушистые цифры заказчика (public/plush/abc, нарезка design/fluffy-cut.mjs), тон по кругу.
// Цвета — пушистый помпон (круглая плашка заказчика) в нужном цвете: светлота меха сохраняется, тон и насыщенность — цветовые.
// Запуск после fluffy-cut: node design/kids-pictures.mjs
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";

const ROOT = "/home/coder/novi/project/gluhonemye/";
const OUT = ROOT + "public/pictures/";
const SIZE = 256, BOX = 220;
const digit = (d, tone) => `${ROOT}public/plush/abc/${34 + d}-${tone}.webp`;

async function place(buffers, gap = -8) {
  const imgs = await Promise.all(buffers.map((b) => sharp(b).resize({ height: BOX }).toBuffer({ resolveWithObject: true })));
  const w = imgs.reduce((s, i) => s + i.info.width, 0) + gap * (imgs.length - 1);
  const k = Math.min(1, BOX / w);
  const row = await Promise.all(imgs.map((i) => sharp(i.data).resize({ height: Math.round(BOX * k) }).toBuffer({ resolveWithObject: true })));
  const W = row.reduce((s, i) => s + i.info.width, 0) + Math.round(gap * k) * (row.length - 1);
  let x = Math.round((SIZE - W) / 2);
  const comps = row.map((i) => { const c = { input: i.data, left: x, top: Math.round((SIZE - i.info.height) / 2) }; x += i.info.width + Math.round(gap * k); return c; });
  return sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(comps).webp({ quality: 88, alphaQuality: 92 });
}

for (let d = 1; d <= 10; d++) {
  const tone = d % 4;
  const parts = d === 10 ? [digit(1, tone), digit(0, tone)] : [digit(d, tone)];
  await (await place(parts)).toFile(`${OUT}cifra-${d}.webp`);
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function rgb2hsl(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
function hsl2rgb(h, s, l) { const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [f(0), f(8), f(4)].map((x) => Math.round(x * 255)); }

const COLORS = { krasnyj: "#D8363C", sinij: "#2F55C8", zheltyj: "#F2C230", zelenyj: "#3E9E4C", belyj: "#F3F0EA", chernyj: "#2E2A2A",
  rozovyj: "#EE8DB4", oranzhevyj: "#EE8630", korichnevyj: "#8A5A3A", seryj: "#9C9A98", goluboj: "#7EC2EC" };
const { data, info } = await sharp(`${ROOT}public/plush/circle-a.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
let ml = 0, n = 0;
for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200) { ml += rgb2hsl(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255)[2]; n++; }
ml /= n;
for (const [slug, color] of Object.entries(COLORS)) {
  const [th, ts, tl] = rgb2hsl(...hex(color));
  const k = 1 - Math.abs(tl - 0.5) * 0.9; // у очень светлых и тёмных цветов размах светлоты меньше — мех не выжигается в белое или чёрное
  const out = Buffer.from(data);
  for (let i = 0; i < out.length; i += 4) {
    if (!out[i + 3]) continue;
    const l = rgb2hsl(out[i] / 255, out[i + 1] / 255, out[i + 2] / 255)[2];
    [out[i], out[i + 1], out[i + 2]] = hsl2rgb(th, ts, Math.min(0.98, Math.max(0.04, tl + (l - ml) * k)));
  }
  const png = await sharp(out, { raw: info }).png().toBuffer();
  await (await place([png], 0)).toFile(`${OUT}cvet-${slug}.webp`);
}
console.log("готово");
