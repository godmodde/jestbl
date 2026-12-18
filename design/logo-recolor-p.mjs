// Перекраска «p» в готовом PNG варианта: мех → T0, пятна → T1. Рисунок пятен, ворс и «A»/«v» не трогаются.
// node recolor-p.mjs <src.png> <out.png> <#мех> <#пятна> [xmax]
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";
sharp.cache(false);
const [,, src, out, h0, h1, XMAX = "714"] = process.argv;
const lin = (c) => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const gam = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
const fL = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, fLi = (t) => t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787;
const rgb2lab = (r, g, b) => { [r, g, b] = [r, g, b].map(lin);
  const x = fL((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = fL(0.2126 * r + 0.7152 * g + 0.0722 * b), z = fL((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const lab2rgb = (L, A, B) => { const y = (L + 16) / 116, x = fLi(A / 500 + y) * 0.95047, yy = fLi(y), z = fLi(y - B / 200) * 1.08883;
  return [3.2406 * x - 1.5372 * yy - 0.4986 * z, -0.9689 * x + 1.8758 * yy + 0.0415 * z, 0.0557 * x - 0.204 * yy + 1.057 * z].map(gam); };
const hex2lab = (h) => rgb2lab(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const T0 = hex2lab(h0), T1 = hex2lab(h1);
// как темнеет настоящий жёлтый мех (исходная «v» заказчика): светлота → (a, b); повёрнут и растянут под T0
const LUT = await (async () => {
  const { data: d } = await sharp("/home/coder/novi/project/gluhonemye/logo/Пушистые буквы «p» и «v».webp").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const sa = new Float64Array(101), sb = new Float64Array(101), c = new Float64Array(101);
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 240) continue; const [Lq, a, b] = rgb2lab(d[i], d[i + 1], d[i + 2]); const hh = Math.atan2(b, a) * 180 / Math.PI;
    if (Math.hypot(a, b) < 25 || hh < 60 || hh > 105) continue; const q = Math.round(Lq); sa[q] += a; sb[q] += b; c[q]++; }
  const lut = []; for (let q = 0; q <= 100; q++) { let A3 = 0, B3 = 0, N = 0; for (let k = -3; k <= 3; k++) { const r = q + k; if (r >= 0 && r <= 100) { A3 += sa[r]; B3 += sb[r]; N += c[r]; } } lut.push(N > 30 ? [A3 / N, B3 / N] : null); }
  const first = lut.findIndex(Boolean), last = 100 - [...lut].reverse().findIndex(Boolean);
  for (let q = 0; q <= 100; q++) if (!lut[q]) lut[q] = lut[q < first ? first : last];
  return lut;
})();
const lutAt = (Lq) => { const q = Math.max(0, Math.min(100, Lq)), i = Math.floor(q), f = q - i, a = LUT[i], b = LUT[Math.min(100, i + 1)]; return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]; };
const r0 = lutAt(T0[0]), lrot = Math.atan2(T0[2], T0[1]) - Math.atan2(r0[1], r0[0]), lsc = Math.hypot(T0[1], T0[2]) / Math.hypot(...r0);
const furAB = (Lq) => { const [a, b] = lutAt(Lq), co = Math.cos(lrot) * lsc, si = Math.sin(lrot) * lsc; return [a * co - b * si, a * si + b * co]; };
const RES = Number(process.env.RES ?? 0.5); // доля собственного разброса оттенка пикселя в меху
const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height, X1 = Number(XMAX) + 1, n = W * H;
const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) { const p = y * W + x, i = p * 4; if (!data[i + 3]) continue; [L[p], A[p], B[p]] = rgb2lab(data[i], data[i + 1], data[i + 2]); }
// 1. грубые опорные цвета по оттенку: синий мех (h 230–290), розовые пятна (h 330–30)
const hue = (p) => ((Math.atan2(B[p], A[p]) * 180) / Math.PI + 360) % 360, chr = (p) => Math.hypot(A[p], B[p]);
const mean = (f) => { const s = [0, 0, 0]; let c = 0; for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) { const p = y * W + x; if (data[p * 4 + 3] < 250 || !f(p)) continue; s[0] += L[p]; s[1] += A[p]; s[2] += B[p]; c++; } return s.map((v) => v / c); };
let S0 = mean((p) => chr(p) > 20 && hue(p) > 230 && hue(p) < 290), S1 = mean((p) => chr(p) > 15 && (hue(p) > 330 || hue(p) < 30));
// 2. доля пятна t — проекция (a, b) на ось мех → пятно; ненадёжна у бесцветных пикселей (белёсые кончики) — там t от соседей
const da = S1[1] - S0[1], db = S1[2] - S0[2], dd = da * da + db * db;
const raw = new Float32Array(n), w = new Float32Array(n);
for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) { const p = y * W + x; const al = data[p * 4 + 3] / 255; if (!al) continue;
  raw[p] = Math.min(1, Math.max(0, ((A[p] - S0[1]) * da + (B[p] - S0[2]) * db) / dd)); const c = chr(p); w[p] = al * Math.min(1, Math.max(0, (c - 8) / 12)); }
const blur = async (arr, s) => { const buf = Buffer.alloc(n); for (let p = 0; p < n; p++) buf[p] = Math.round(Math.min(1, Math.max(0, arr[p])) * 255);
  const o = await sharp(buf, { raw: { width: W, height: H, channels: 1 } }).blur(s).extractChannel(0).raw().toBuffer(); return Float32Array.from(o, (v) => v / 255); };
const tw = new Float32Array(n); for (let p = 0; p < n; p++) tw[p] = raw[p] * w[p];
const [btw, bw] = await Promise.all([blur(tw, 4), blur(w, 4)]);
const T = new Float32Array(n); for (let p = 0; p < n; p++) { const near = bw[p] > 0.01 ? btw[p] / bw[p] : 0; T[p] = w[p] * raw[p] + (1 - w[p]) * near; }
S0 = mean((p) => T[p] < 0.1); S1 = mean((p) => T[p] > 0.9);
// у края пятна исходник темнее (тень розового на синем): после перекраски пятна темнее меха, и эта тень читается обводкой —
// у края гасим тёмное отклонение пятна и его лишнюю насыщенность
const fm = new Float32Array(n); for (let p = 0; p < n; p++) fm[p] = data[p * 4 + 3] > 128 && T[p] < 0.5 ? 1 : 0;
const NF = await blur(fm, Number(process.env.RIM ?? 2.5));
// 3. статистика светлоты зон
const sd = (f, m) => { let s = 0, c = 0; for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) { const p = y * W + x; if (data[p * 4 + 3] < 250 || !f(p)) continue; s += (L[p] - m) ** 2; c++; } return Math.sqrt(s / c); };
const sd0 = sd((p) => T[p] < 0.1, S0[0]), sd1 = sd((p) => T[p] > 0.9, S1[0]);
console.log("мех", S0.map((v) => v.toFixed(1)).join(","), "sd", sd0.toFixed(1), "→", T0.map((v) => v.toFixed(1)).join(","));
console.log("пятна", S1.map((v) => v.toFixed(1)).join(","), "sd", sd1.toFixed(1), "→", T1.map((v) => v.toFixed(1)).join(","));
// 4. цвет: опорный цвет зоны + собственное отклонение пикселя (a, b повёрнуты и растянуты вместе с опорным; светлота — сдвиг зоны)
const E0 = Number(process.env.E0 ?? 0.3);
const K0 = Number(process.env.K0 ?? 1), K1 = Number(process.env.K1 ?? 1);
const lrot0 = Math.atan2(T0[2], T0[1]) - Math.atan2(S0[2], S0[1]), sc0 = Math.hypot(T0[1], T0[2]) / Math.hypot(S0[1], S0[2]);
const o = Buffer.from(data);
for (let y = 0; y < H; y++) for (let x = 0; x < X1; x++) { const p = y * W + x, i = p * 4; if (!data[i + 3]) continue;
  const x0 = Math.min(1, Math.max(0, (T[p] - E0) / (1 - 2 * E0))), t = x0 * x0 * (3 - 2 * x0);
  const rim0 = t * Math.min(1, 2.2 * NF[p]);
  const sa = S0[1] + t * (S1[1] - S0[1]), sb = S0[2] + t * (S1[2] - S0[2]), ta = T0[1] + t * (T1[1] - T0[1]), tb = T0[2] + t * (T1[2] - T0[2]);
  const cs = Math.hypot(sa, sb), ct = Math.hypot(ta, tb), rot = Math.atan2(tb, ta) - Math.atan2(sb, sa), sc = cs > 4 ? Math.min(2.5, ct / cs) : 1;
  const ra = (A[p] - sa) * (1 - 0.7 * rim0), rb = (B[p] - sb) * (1 - 0.7 * rim0), co = Math.cos(rot) * sc, si = Math.sin(rot) * sc;
  const sL = S0[0] + t * (S1[0] - S0[0]), tL = T0[0] + t * (T1[0] - T0[0]), k = K0 + t * (K1 - K0);
  const rim = rim0, dL = (L[p] - sL) * k;
  const nL = tL + (dL < 0 ? dL * (1 - rim) : dL);
  // мех: оттенок по LUT для новой светлоты + ослабленный собственный разброс пикселя (относительно синего меха)
  const [fa, fb] = furAB(nL), c0 = Math.cos(lrot0) * sc0, s0 = Math.sin(lrot0) * sc0, ea = (A[p] - S0[1]) * RES, eb = (B[p] - S0[2]) * RES;
  const Fa = fa + ea * c0 - eb * s0, Fb = fb + ea * s0 + eb * c0;
  // пятна: опорный цвет + разброс, повёрнутый вместе с ним
  const Sa = ta + ra * co - rb * si, Sb = tb + ra * si + rb * co;
  [o[i], o[i + 1], o[i + 2]] = lab2rgb(nL, Fa + t * (Sa - Fa), Fb + t * (Sb - Fb)); }
await sharp(o, { raw: info }).png({ compressionLevel: 9 }).toFile(out);
console.log(out);
