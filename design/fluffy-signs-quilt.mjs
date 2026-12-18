// Мех букв на цифрах и знаках (заказчик 2026-12-07: «скопируй паттерн букв на цифры и символы в точности, без потери качества,
// нельзя допускать липкости»). Перенос текстуры лоскутами (image quilting, Efros–Freeman, вариант texture transfer):
// картинка знака собирается из настоящих кусков пушистых букв того же шрифта (sbix 440, родное разрешение, без масштабирования).
// Кусок подбирается по месту в форме — по полю расстояния до кромки (глубина в штрихе, положение и направление кромки),
// поэтому к кромке идёт кромка с тем же светом и ворсом, внутрь — внутренний мех; и по совпадению с уже положенными соседями.
// Стык — по шву минимальной разницы (между ворсинками), без смешивания прозрачностью: смешивание и даёт «липкий», размазанный мех.
// Форма знака — текущая картинка в шрифте (цифры — лист заказчика, знаки — v2); кромка — мягкая 1,5 px, как у букв.
// Запуск: node design/fluffy-signs-quilt.mjs <шрифт сайта.woff2> <выход.woff2> [лист проверки.png]
import fs from "node:fs";
import zlib from "node:zlib";
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";
import { readWoff2, writeWoff2 } from "./woff2-lite.mjs";
sharp.cache(false);
const [,, src, out, sheetOut] = process.argv;
const RU = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ", SIGNS = "0123456789–—-.,:!?«»()%№₽…+·";
const P = 48, O = 16, STEP = P - O, DMAX = 26, DMIN = -8, CAND = 1800, TOPK = 3, WG = 1.0, WC = 0.012, WL = 12;
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

const font = readWoff2(fs.readFileSync(src)), T = (tag) => font.tables.find((t) => t.tag === tag);
const cmap = (() => { const d = T("cmap").data, n = d.readUInt16BE(2), map = new Map();
  for (let i = 0; i < n; i++) { const off = d.readUInt32BE(4 + 8 * i + 4); if (d.readUInt16BE(off) !== 4) continue; const segX2 = d.readUInt16BE(off + 6), ends = off + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
    for (let s = 0; s < segX2 / 2; s++) { const e = d.readUInt16BE(ends + 2 * s), st = d.readUInt16BE(starts + 2 * s), dl = d.readInt16BE(deltas + 2 * s), ro = d.readUInt16BE(ranges + 2 * s);
      for (let c = st; c <= e && c !== 0xffff; c++) { let g; if (!ro) g = (c + dl) & 0xffff; else { g = d.readUInt16BE(ranges + 2 * s + ro + 2 * (c - st)); if (g) g = (g + dl) & 0xffff; } if (g) map.set(c, g); } } }
  return map; })();
const sb = T("sbix").data, so = sb.readUInt32BE(8); if (sb.readUInt16BE(so) !== 440) throw new Error("ждали страйк sbix 440");
const sbixRec = (g) => sb.subarray(so + sb.readUInt32BE(so + 4 + 4 * g), so + sb.readUInt32BE(so + 4 + 4 * (g + 1)));
const raw = async (png) => { const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, W: info.width, H: info.height }; };

// поле расстояния со знаком (фаска 1 / √2, два прохода): + внутри, − снаружи, в пикселях
function sdf(a, W, H) {
  const inside = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) inside[i] = a[i] >= 0.5 ? 1 : 0;
  const pass = (target) => { const d = new Float32Array(W * H); for (let i = 0; i < W * H; i++) d[i] = inside[i] === target ? 1e6 : 0;
    const R2 = Math.SQRT2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue; let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + 1); if (y > 0) { v = Math.min(v, d[i - W] + 1); if (x > 0) v = Math.min(v, d[i - W - 1] + R2); if (x < W - 1) v = Math.min(v, d[i - W + 1] + R2); } d[i] = v; }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue; let v = d[i];
      if (x < W - 1) v = Math.min(v, d[i + 1] + 1); if (y < H - 1) { v = Math.min(v, d[i + W] + 1); if (x < W - 1) v = Math.min(v, d[i + W + 1] + R2); if (x > 0) v = Math.min(v, d[i + W - 1] + R2); } d[i] = v; }
    return d; };
  const din = pass(1), dout = pass(0), s = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) s[i] = inside[i] ? din[i] - 0.5 : 0.5 - dout[i];
  return s;
}
const clampS = (v) => Math.max(DMIN, Math.min(DMAX, v));
// ориентация штриха (0…π): структурный тензор градиента поля, размытый на σ ≈ полштриха — в глубине штриха мех идёт вдоль него
async function orient(sf, W, H) {
  const gx = new Float32Array(W * H), gy = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; gx[i] = (sf[i + 1] - sf[i - 1]) / 2; gy[i] = (sf[i + W] - sf[i - W]) / 2; }
  const bl = async (arr) => { let mn = Infinity, mx = -Infinity; for (const v of arr) { if (v < mn) mn = v; if (v > mx) mx = v; } const k = mx > mn ? 255 / (mx - mn) : 0;
    const u8 = Buffer.from(Array.from(arr, (v) => Math.round((v - mn) * k))); const o = await sharp(u8, { raw: { width: W, height: H, channels: 1 } }).blur(12).extractChannel(0).raw().toBuffer();
    return Float32Array.from(o, (v) => (k ? v / k + mn : mn)); };
  const [xx, xy, yy] = await Promise.all([bl(gx.map((v, i) => v * v)), bl(gx.map((v, i) => v * gy[i])), bl(gy.map((v) => v * v))]);
  const th = new Float32Array(W * H); for (let i = 0; i < W * H; i++) th[i] = (0.5 * Math.atan2(2 * xy[i], xx[i] - yy[i]) + Math.PI) % Math.PI; return th;
}
const binOf = (s, i, W, th) => { const v = clampS(s[i]); const b = Math.min(8, Math.floor((v - DMIN) / 4)); if (b >= 7) return b * 8 + (Math.floor((th[i] / Math.PI) * 4) % 4); // глубоко внутри — по направлению штриха
  const gx = s[i + 1] - s[i - 1], gy = s[i + W] - s[i - W], ang = Math.floor((((Math.atan2(gy, gx) + Math.PI) / (2 * Math.PI)) * 8) % 8); return b * 8 + ang; };

// ── образцы: все буквы ──
const EX = [];
for (const ch of RU) { const g = cmap.get(ch.codePointAt(0)), r = await raw(sbixRec(g).subarray(8)), a = new Float32Array(r.W * r.H);
  for (let i = 0; i < a.length; i++) a[i] = r.d[i * 4 + 3] / 255; const sf = sdf(a, r.W, r.H); EX.push({ ...r, a, s: sf, th: await orient(sf, r.W, r.H) }); }
// суммарная таблица светлоты плотного меха — средняя светлота лоскута за O(1); лоскут из складки или тени просвета темнее нормы своего места
for (const e of EX) { const S1 = new Float64Array((e.W + 1) * (e.H + 1)), S0 = new Float64Array((e.W + 1) * (e.H + 1));
  for (let y = 0; y < e.H; y++) for (let x = 0; x < e.W; x++) { const i = (y * e.W + x) * 4, ok = e.d[i + 3] >= 230 ? 1 : 0, l = ok * (0.2126 * e.d[i] + 0.7152 * e.d[i + 1] + 0.0722 * e.d[i + 2]), j = (y + 1) * (e.W + 1) + x + 1;
    S1[j] = l + S1[j - 1] + S1[j - e.W - 1] - S1[j - e.W - 2]; S0[j] = ok + S0[j - 1] + S0[j - e.W - 1] - S0[j - e.W - 2]; }
  e.lum = (x, y) => { const a = y * (e.W + 1) + x, b = a + P, c = a + P * (e.W + 1), d = c + P, n = S0[d] - S0[b] - S0[c] + S0[a]; return n > 40 ? (S1[d] - S1[b] - S1[c] + S1[a]) / n : -1; }; }
const index = new Map();
const binLum = new Map();
EX.forEach((e, ei) => { for (let y = 1; y + P < e.H - 1; y += 2) for (let x = 1; x + P < e.W - 1; x += 2) { const c = (y + (P >> 1)) * e.W + x + (P >> 1); const s = e.s[c]; if (s < DMIN - 2) continue;
  const k = binOf(e.s, c, e.W, e.th); let l = index.get(k); if (!l) index.set(k, (l = [])); l.push([ei, x, y]);
  const lm = e.lum(x, y); if (lm >= 0) { const b = binLum.get(k) ?? [0, 0]; b[0] += lm; b[1]++; binLum.set(k, b); } } });
const normLum = (k) => { const b = binLum.get(k); return b && b[1] > 20 ? b[0] / b[1] : -1; };

// ── сборка одного знака ──
async function synth(g) {
  const t = await raw(sbixRec(g).subarray(8)), W = t.W, H = t.H, a = new Float32Array(W * H);
  for (let i = 0; i < a.length; i++) a[i] = t.d[i * 4 + 3] / 255;
  const s = sdf(a, W, H), th = await orient(s, W, H), fs_ = new Float32Array(W * H); for (let i = 0; i < W * H; i++) fs_[i] = clampS(s[i]);
  // холст с полем P вокруг — лоскуты не упираются в край
  const PW = W + 2 * P, PH = H + 2 * P, cv = new Uint8ClampedArray(PW * PH * 4), filled = new Uint8Array(PW * PH), src = new Int32Array(PW * PH * 3).fill(-1);
  const ts = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? DMIN : fs_[y * W + x]); // поле знака в координатах картинки
  const choice = new Map();
  for (let py = -O; py < H; py += STEP) for (let px = -O; px < W; px += STEP) {
    let any = false; for (let y = 0; y < P && !any; y += 3) for (let x = 0; x < P; x += 3) if (ts(px + x, py + y) > DMIN + 1) { any = true; break; }
    if (!any) continue;
    const cx = Math.min(W - 2, Math.max(1, px + (P >> 1))), cy = Math.min(H - 2, Math.max(1, py + (P >> 1)));
    let k = binOf(s, cy * W + cx, W, th), list = index.get(k) ?? [];
    if (list.length < 300) { const b = Math.floor(k / 8), m = b >= 7 ? 4 : 8, a0 = k % 8; for (const kk of [b * 8 + ((a0 + 1) % m), b * 8 + ((a0 + m - 1) % m), (b - 1) * 8 + a0, (b + 1) * 8 + a0]) list = list.concat(index.get(kk) ?? []); }
    if (!list.length) list = [].concat(...index.values());
    const cands = []; for (let i = 0; i < CAND; i++) cands.push(list[(rnd() * list.length) | 0]);
    // согласованность: продолжение соседних лоскутов из того же места образца
    for (const [dx, dy] of [[-STEP, 0], [0, -STEP], [STEP, -STEP]]) { const c = choice.get(`${px + dx},${py + dy}`); if (c) { const e = EX[c[0]], nx = c[1] - dx, ny = c[2] - dy; if (nx >= 1 && ny >= 1 && nx + P < e.W - 1 && ny + P < e.H - 1) cands.push([c[0], nx, ny]); } }
    const scored = [], nl = normLum(k);
    for (const [ei, ex, ey] of cands) { const e = EX[ei]; let cost = 0; const lm = e.lum(ex, ey); if (nl >= 0 && lm >= 0) cost += WL * (lm - nl) ** 2;
      for (let y = 0; y < P; y += 2) for (let x = 0; x < P; x += 2) { const dv = ts(px + x, py + y) - clampS(e.s[(ey + y) * e.W + ex + x]); cost += WG * dv * dv; }
      for (let y = 0; y < P; y += 2) for (let x = 0; x < P; x += 2) { if (x >= O && y >= O) continue; const ci = (py + P + y) * PW + px + P + x; if (!filled[ci]) continue;
        const si = ((ey + y) * e.W + ex + x) * 4, cj = ci * 4; for (let c = 0; c < 4; c++) { const dv = cv[cj + c] - e.d[si + c]; cost += WC * dv * dv; } }
      scored.push([cost, ei, ex, ey]); }
    scored.sort((p, q) => p[0] - q[0]); const [, ei, ex, ey] = scored[(rnd() * Math.min(TOPK, scored.length)) | 0], e = EX[ei];
    choice.set(`${px},${py}`, [ei, ex, ey]);
    // шов минимальной разницы в полосах перекрытия (слева — вертикальный, сверху — горизонтальный)
    const err = (x, y) => { const ci = (py + P + y) * PW + px + P + x; if (!filled[ci]) return 0; const si = ((ey + y) * e.W + ex + x) * 4, cj = ci * 4; let v = 0; for (let c = 0; c < 4; c++) { const dv = cv[cj + c] - e.d[si + c]; v += dv * dv; } return v; };
    const take = new Uint8Array(P * P).fill(1);
    const cut = (vertical) => { const L = P, Wd = O, E = new Float32Array(L * Wd), B = new Int8Array(L * Wd);
      for (let i = 0; i < L; i++) for (let j = 0; j < Wd; j++) { const e0 = vertical ? err(j, i) : err(i, j); let best = 0, bj = 0;
        if (i) { best = Infinity; for (const dj of [-1, 0, 1]) { const jj = j + dj; if (jj < 0 || jj >= Wd) continue; const v = E[(i - 1) * Wd + jj]; if (v < best) { best = v; bj = dj; } } }
        E[i * Wd + j] = e0 + best; B[i * Wd + j] = bj; }
      let j = 0, best = Infinity; for (let jj = 0; jj < Wd; jj++) if (E[(L - 1) * Wd + jj] < best) { best = E[(L - 1) * Wd + jj]; j = jj; }
      for (let i = L - 1; i >= 0; i--) { for (let jj = 0; jj < j; jj++) { if (vertical) take[i * P + jj] = 0; else take[jj * P + i] = 0; } j += B[i * Wd + j]; } };
    cut(true); cut(false);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const ci = (py + P + y) * PW + px + P + x; if (filled[ci] && !take[y * P + x]) continue;
      const si = ((ey + y) * e.W + ex + x) * 4; for (let c = 0; c < 4; c++) cv[ci * 4 + c] = e.d[si + c]; filled[ci] = 1; }
  }
  // кромка — по форме знака (1,5 px); цвет — из собранного меха, просветы внутри формы — цветом соседнего плотного меха
  const outp = Buffer.alloc(W * H * 4), dense = new Float32Array(W * H), col = [0, 1, 2].map(() => new Float32Array(W * H));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, ci = ((y + P) * PW + x + P) * 4; const ok = cv[ci + 3] >= 8 ? 1 : 0; dense[i] = ok; for (let c = 0; c < 3; c++) col[c][i] = cv[ci + c] * ok; }
  const blurF = async (arr, sg) => { const pad = Math.ceil(3 * sg + 2), WW = W + 2 * pad, HH = H + 2 * pad, u = new Float32Array(WW * HH); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) u[(y + pad) * WW + x + pad] = arr[y * W + x];
    const u8 = Buffer.from(u.map((v) => Math.round(Math.min(255, Math.max(0, v))))); const o = await sharp(u8, { raw: { width: WW, height: HH, channels: 1 } }).blur(sg).extractChannel(0).raw().toBuffer();
    const r = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) r[y * W + x] = o[(y + pad) * WW + x + pad]; return r; };
  const bw = await blurF(dense.map((v) => v * 255), 3), bc = await Promise.all(col.map((c) => blurF(c, 3)));
  const bw2 = await blurF(dense.map((v) => v * 255), 14), bc2 = await Promise.all(col.map((c) => blurF(c, 14)));
  let holes = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, al = Math.min(1, Math.max(0, (s[i] + 0.75) / 1.5)); if (al <= 0) continue; const ci = ((y + P) * PW + x + P) * 4;
    if (dense[i]) for (let c = 0; c < 3; c++) outp[i * 4 + c] = cv[ci + c]; else { holes++; const near = bw[i] > 20, w = Math.max(1, near ? bw[i] : bw2[i]); for (let c = 0; c < 3; c++) outp[i * 4 + c] = Math.round(((near ? bc : bc2)[c][i] / w) * 255); }
    outp[i * 4 + 3] = Math.round(al * 255); }
  return { W, H, png: await sharp(outp, { raw: { width: W, height: H, channels: 4 } }).png({ palette: true, colors: 256, quality: 100, effort: 10 }).toBuffer(), holes };
}

const made = new Map();
for (const ch of SIGNS) { const g = cmap.get(ch.codePointAt(0)); if (!g || made.has(g) || sbixRec(g).length <= 8) continue; const r = await synth(g); made.set(g, r); process.stdout.write(`${ch}(${r.holes}) `); }
console.log();

// ── в шрифт: sbix 440 — как есть; CBDT и SVG — уменьшение до размера их картинок ──
const fit = async (g, w, h) => { const m = made.get(g); return m.W === w && m.H === h ? m.png : sharp(m.png).resize(w, h, { kernel: "lanczos3", fit: "fill" }).png({ palette: true, colors: 256, quality: 100, effort: 10 }).toBuffer(); };
{ const numGlyphs = T("maxp").data.readUInt16BE(4), glyphs = [];
  for (let g = 0; g < numGlyphs; g++) { let rec = sbixRec(g); if (made.has(g)) rec = Buffer.concat([rec.subarray(0, 8), made.get(g).png]); glyphs.push(rec); }
  const hdr = Buffer.alloc(4 + 4 * (numGlyphs + 1)); hdr.writeUInt16BE(440, 0); hdr.writeUInt16BE(sb.readUInt16BE(so + 2), 2);
  let off = hdr.length; glyphs.forEach((x, i) => { hdr.writeUInt32BE(off, 4 + 4 * i); off += x.length; }); hdr.writeUInt32BE(off, 4 + 4 * numGlyphs);
  const head = Buffer.alloc(12); head.writeUInt16BE(sb.readUInt16BE(0), 0); head.writeUInt16BE(sb.readUInt16BE(2), 2); head.writeUInt32BE(1, 4); head.writeUInt32BE(12, 8);
  T("sbix").data = Buffer.concat([head, hdr, ...glyphs]); }
{ const loc = Buffer.from(T("CBLC").data), cb = T("CBDT").data, parts = [cb.subarray(0, 4)]; let pos = 4;
  const arr = loc.readUInt32BE(8), first = loc.readUInt16BE(arr), last = loc.readUInt16BE(arr + 2), st = arr + loc.readUInt32BE(arr + 4), base = loc.readUInt32BE(st + 4); loc.writeUInt32BE(pos, st + 4);
  for (let i = 0; i <= last - first; i++) { const o0 = loc.readUInt32BE(st + 8 + 4 * i), o1 = loc.readUInt32BE(st + 8 + 4 * (i + 1)); let rec = cb.subarray(base + o0, base + o1);
    if (made.has(first + i) && rec.length > 9) { const png = await fit(first + i, rec[1], rec[0]), m = Buffer.from(rec.subarray(0, 9)); m.writeUInt32BE(png.length, 5); rec = Buffer.concat([m, png]); }
    loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4), st + 8 + 4 * i); parts.push(rec); pos += rec.length; }
  loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4), st + 8 + 4 * (last - first + 1)); T("CBDT").data = Buffer.concat(parts); T("CBLC").data = loc; }
{ const t = T("SVG "), d = t.data, lo = d.readUInt32BE(2), n = d.readUInt16BE(lo), docs = [];
  for (let i = 0; i < n; i++) { const e = lo + 2 + 12 * i, g = d.readUInt16BE(e); let doc = d.subarray(lo + d.readUInt32BE(e + 4), lo + d.readUInt32BE(e + 4) + d.readUInt32BE(e + 8));
    if (made.has(g)) { let txt = zlib.gunzipSync(doc).toString("utf8"); const m = txt.match(/base64,([A-Za-z0-9+/=]+)/), meta = await sharp(Buffer.from(m[1], "base64")).metadata();
      txt = txt.replace(m[1], (await fit(g, meta.width, meta.height)).toString("base64")); doc = zlib.gzipSync(Buffer.from(txt, "utf8"), { level: 9 }); }
    docs.push([g, d.readUInt16BE(e + 2), doc]); }
  const idx = Buffer.alloc(2 + 12 * n); idx.writeUInt16BE(n, 0); let off = idx.length;
  docs.forEach(([s0, e2, doc], i) => { idx.writeUInt16BE(s0, 2 + 12 * i); idx.writeUInt16BE(e2, 4 + 12 * i); idx.writeUInt32BE(off, 6 + 12 * i); idx.writeUInt32BE(doc.length, 10 + 12 * i); off += doc.length; });
  const head = Buffer.alloc(10); head.writeUInt32BE(10, 2); t.data = Buffer.concat([head, idx, ...docs.map((x) => x[2])]); }
fs.writeFileSync(out, writeWoff2(font));
console.log(`знаков собрано: ${made.size}, ${(fs.statSync(out).size / 1e6).toFixed(2)} МБ`);

// лист проверки: собранные знаки рядом с буквами, на белом
if (sheetOut) { const tiles = [];
  for (const ch of "ДАВАЙ") tiles.push(await sharp(sbixRec(cmap.get(ch.codePointAt(0))).subarray(8)).toBuffer());
  for (const [, m] of made) tiles.push(m.png);
  const hs = await Promise.all(tiles.map((b) => sharp(b).metadata())); const cell = 380, cols = 9, rows = Math.ceil(tiles.length / cols);
  await sharp({ create: { width: cols * cell, height: rows * cell, channels: 3, background: "#ffffff" } })
    .composite(tiles.map((b, i) => ({ input: b, left: (i % cols) * cell + Math.round((cell - hs[i].width) / 2), top: Math.floor(i / cols) * cell + Math.round((cell - hs[i].height) / 2) }))).png().toFile(sheetOut); }
