// Скругление контура пушистой буквы: силуэт (непрозрачность ≥ 0,5) размывается и снова режется по 0,5 — тонкие пряди и пучки,
// торчащие за контур, уходят, углы скругляются; кромка — мягкая (≈1,5 px). Просветы у кромки внутри нового контура
// заливаются цветом соседнего плотного меха; полупрозрачные пиксели бывшей кромки (подмешан фон) — тоже.
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";
sharp.cache(false);
const blur1 = async (arr, W, H, s, pad) => {
  const P = Math.ceil(pad), WW = W + 2 * P, HH = H + 2 * P, buf = new Float32Array(WW * HH);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) buf[(y + P) * WW + x + P] = arr[y * W + x];
  const u8 = Buffer.alloc(WW * HH); for (let i = 0; i < u8.length; i++) u8[i] = Math.round(Math.min(1, Math.max(0, buf[i])) * 255);
  const o = await sharp(u8, { raw: { width: WW, height: HH, channels: 1 } }).blur(Math.max(0.3, s)).extractChannel(0).raw().toBuffer();
  const out = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y * W + x] = o[(y + P) * WW + x + P] / 255; return out;
};
const blurF = async (arr, W, H, s) => { // цвет 0…255, поле вокруг пустое
  const P = Math.ceil(3 * s + 2), WW = W + 2 * P, HH = H + 2 * P, u8 = Buffer.alloc(WW * HH);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) u8[(y + P) * WW + x + P] = Math.round(Math.min(255, Math.max(0, arr[y * W + x])));
  const o = await sharp(u8, { raw: { width: WW, height: HH, channels: 1 } }).blur(Math.max(0.3, s)).extractChannel(0).raw().toBuffer();
  const out = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[y * W + x] = o[(y + P) * WW + x + P]; return out;
};
export async function roundGlyph(png, K = 0.02, ref = null) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, n = W * H, R = ref ?? H, s = K * R;
  const a = new Float32Array(n), S = new Float32Array(n), dense = new Float32Array(n);
  for (let p = 0; p < n; p++) { a[p] = data[p * 4 + 3] / 255; S[p] = a[p] >= 0.5 ? 1 : 0; dense[p] = a[p] >= 0.9 ? 1 : 0; }
  // просветы букв (замкнутые прозрачные области, не касаются края картинки) — внешний контур скругляется без них,
  // сами просветы сохраняют размер: свой, более мягкий порог
  const lab = new Int32Array(n).fill(-1), counter = new Float32Array(n); let id = 0;
  for (let p0 = 0; p0 < n; p0++) { if (S[p0] || lab[p0] >= 0) continue; const st = [p0], comp = []; lab[p0] = id; let edge = false;
    while (st.length) { const p = st.pop(); comp.push(p); const x = p % W, y = (p / W) | 0; if (!x || !y || x === W - 1 || y === H - 1) edge = true;
      for (const q of [p - 1, p + 1, p - W, p + W]) if (q >= 0 && q < n && !S[q] && lab[q] < 0 && Math.abs((q % W) - x) <= 1) { lab[q] = id; st.push(q); } }
    if (!edge) for (const p of comp) counter[p] = 1; id++; }
  const Sf = S.map((v, p) => Math.max(v, counter[p]));
  const B = await blur1(Sf, W, H, s, 3 * s + 2), Bc = await blur1(counter, W, H, 0.5 * s, 1.5 * s + 2);
  const gc = (0.5 * s * Math.sqrt(2 * Math.PI)) / 1.5;
  const g = (s * Math.sqrt(2 * Math.PI)) / 1.5; // переход кромки ≈ 1,5 px
  // цвет соседнего плотного меха (два масштаба)
  const est = async (sg) => { const w = await blurF(dense.map((v) => v * 255), W, H, sg); const ch = [];
    for (let k = 0; k < 3; k++) { const c = new Float32Array(n); for (let p = 0; p < n; p++) c[p] = (data[p * 4 + k] * dense[p]); ch.push(await blurF(c, W, H, sg)); }
    return { w, ch }; };
  const e1 = await est(Math.max(1, 0.012 * R)), e2 = await est(Math.max(2, 0.04 * R));
  const out = Buffer.alloc(n * 4);
  for (let p = 0; p < n; p++) {
    const e = Math.min(1, Math.max(0, (B[p] - 0.5) * g + 0.5)) * (1 - Math.min(1, Math.max(0, (Bc[p] - 0.42) * gc + 0.5))); if (e <= 0) continue;
    const src = e1.w[p] > 30 ? e1 : e2, ww = Math.max(1, src.w[p]);
    const t = Math.min(1, Math.max(0, (a[p] - 0.5) / 0.45)), wO = t * t * (3 - 2 * t); // доля собственного цвета пикселя
    for (let k = 0; k < 3; k++) out[p * 4 + k] = Math.round(data[p * 4 + k] * wO + (src.ch[k][p] / ww) * 255 * (1 - wO));
    out[p * 4 + 3] = Math.round(255 * e);
  }
  return sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ palette: true, colors: 256, quality: 100, effort: 10 }).toBuffer();
}
