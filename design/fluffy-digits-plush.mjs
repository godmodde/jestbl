// Пушистые цифры и тире в шрифте сайта (заказчик 2026-12-07: «сделай цифры паттерном букв, такими же пушистыми, без потери качества;
// сейчас выглядят нарисованными карандашом»). Цифры v2 (Nunito Black в плоском меху) заменяются цифрами с листа заказчика
// fluffy/Пушистые розовые цифры 0–9.webp — тот же материал, что у букв, на листе ≈390 px в высоту (в шрифте нужно ≤348 — только уменьшение).
// Нарезка — как в design/fluffy-cut.mjs (ядра знаков → мех ближайшему ядру). Светлота подгоняется к буквам (фильтр тона на сайте
// красит по светлоте — иначе цифры вышли бы светлее букв), кромка скругляется как у букв. Высота картинки и привязка (левый край,
// базовая линия) — как у цифры v2; ширина — по пропорциям пушистой цифры, ширина знака (hmtx, CBDT) пересчитывается.
// Запуск: node design/fluffy-digits-plush.mjs <шрифт сайта.woff2> <выход.woff2>
import fs from "node:fs";
import zlib from "node:zlib";
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";
import { readWoff2, writeWoff2 } from "./woff2-lite.mjs";
import { roundGlyph } from "./fluffy-round-glyph.mjs";
sharp.cache(false);
const SHEET = "/home/coder/novi/project/gluhonemye/fluffy/Пушистые розовые цифры 0–9.webp", K = 0.018;
const [,, src, out] = process.argv;
const font = readWoff2(fs.readFileSync(src)), T = (tag) => font.tables.find((t) => t.tag === tag);

// ── нарезка листа цифр ──
const { data: sd, info: si } = await sharp(SHEET).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = si.width, H = si.height, N = W * H;
const dist = new Float32Array(N); for (let i = 0; i < N; i++) dist[i] = sd[i * 4 + 3] > 128 ? 1e9 : 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (dist[i]) dist[i] = Math.min(dist[i], x ? dist[i - 1] + 1 : 1, y ? dist[i - W] + 1 : 1); }
for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (dist[i]) dist[i] = Math.min(dist[i], x < W - 1 ? dist[i + 1] + 1 : 1, y < H - 1 ? dist[i + W] + 1 : 1); }
const lab = new Int32Array(N).fill(-1), cores = [];
for (let p = 0; p < N; p++) { if (lab[p] >= 0 || dist[p] <= 16) continue; const st = [p], id = cores.length; lab[p] = id; let n = 0, sx = 0, sy = 0;
  while (st.length) { const q = st.pop(), x = q % W; n++; sx += x; sy += (q / W) | 0; for (const r of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (r >= 0 && r < N && lab[r] < 0 && dist[r] > 16) { lab[r] = id; st.push(r); } }
  cores.push({ id, n, cx: sx / n, cy: sy / n }); }
const big = cores.filter((c) => c.n > 3000).sort((a, b) => a.cy - b.cy);
if (big.length !== 10) throw new Error(`ядер цифр ${big.length}, ждали 10`);
const order = [...big.slice(0, 5).sort((a, b) => a.cx - b.cx), ...big.slice(5).sort((a, b) => a.cx - b.cx)]; // 0–4, 5–9
const digitOf = new Map(order.map((c, d) => [c.id, d])), owner = new Int32Array(N).fill(-1), qq = new Int32Array(N); let qh = 0, qt = 0;
for (let p = 0; p < N; p++) if (lab[p] >= 0 && digitOf.has(lab[p])) { owner[p] = digitOf.get(lab[p]); qq[qt++] = p; }
while (qh < qt) { const p = qq[qh++], x = p % W; for (const r of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (r >= 0 && r < N && owner[r] < 0 && sd[r * 4 + 3] > 0) { owner[r] = owner[p]; qq[qt++] = r; } }
const cut = [];
for (let d = 0; d < 10; d++) { let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let p = 0; p < N; p++) if (owner[p] === d && sd[p * 4 + 3] >= 128) { const x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const m = 6; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(W - 1, x1 + m); y1 = Math.min(H - 1, y1 + m);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (y0 + y) * W + x0 + x; if (owner[s] !== d) continue; sd.copy(buf, (y * w + x) * 4, s * 4, s * 4 + 4); }
  cut.push({ w, h, buf }); }

// Тире «–»: на листе его нет — как в design/fluffy-cut.mjs, из верхней перекладины «7»: левая часть с круглым концом и её зеркальная копия
{ const c = cut[7], w7 = c.w, h7 = c.h, a = (x, y) => c.buf[(y * w7 + x) * 4 + 3];
  const widthAt = (y) => { let n = 0; for (let x = 0; x < w7; x++) if (a(x, y) > 128) n++; return n; }, wide = (y) => widthAt(y) > w7 * 0.7;
  let top = 0; while (top < h7 && !wide(top)) top++; let bot = top; while (bot < h7 && wide(bot)) bot++;
  const pad = Math.round((bot - top) * 0.3), y0 = Math.max(0, top - pad), y1 = Math.min(h7 - 1, bot + pad), half = Math.round(w7 * 0.4), h = y1 - y0 + 1, w = half * 2, buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < half; x++) { const s = ((y0 + y) * w7 + x) * 4; for (const dx of [x, w - 1 - x]) c.buf.copy(buf, (y * w + dx) * 4, s, s + 4); }
  cut.push({ w, h, buf }); }

// ── светлота: среднее и разброс как у букв (по светлоте sRGB, как считает фильтр тона) ──
const lumStats = (bufs) => { let s = 0, s2 = 0, n = 0; for (const b of bufs) for (let i = 0; i < b.length; i += 4) { if (b[i + 3] < 230) continue; const l = (0.2126 * b[i] + 0.7152 * b[i + 1] + 0.0722 * b[i + 2]) / 255; s += l; s2 += l * l; n++; } const m = s / n; return [m, Math.sqrt(s2 / n - m * m)]; };
const c1 = (() => { const d = T("cmap").data, n = d.readUInt16BE(2), map = new Map();
  for (let i = 0; i < n; i++) { const off = d.readUInt32BE(4 + 8 * i + 4); if (d.readUInt16BE(off) !== 4) continue; const segX2 = d.readUInt16BE(off + 6), ends = off + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
    for (let s = 0; s < segX2 / 2; s++) { const e = d.readUInt16BE(ends + 2 * s), st = d.readUInt16BE(starts + 2 * s), dl = d.readInt16BE(deltas + 2 * s), ro = d.readUInt16BE(ranges + 2 * s);
      for (let c = st; c <= e && c !== 0xffff; c++) { let g; if (!ro) g = (c + dl) & 0xffff; else { g = d.readUInt16BE(ranges + 2 * s + ro + 2 * (c - st)); if (g) g = (g + dl) & 0xffff; } if (g) map.set(c, g); } } }
  return map; })();
const sb = T("sbix").data, so = sb.readUInt32BE(8); if (sb.readUInt16BE(so) !== 440) throw new Error("ждали один страйк sbix 440");
const sbixRec = (g) => { const o0 = sb.readUInt32BE(so + 4 + 4 * g), o1 = sb.readUInt32BE(so + 4 + 4 * (g + 1)); return sb.subarray(so + o0, so + o1); };
const letterBufs = await Promise.all([..."АБВОРСЖ"].map(async (ch) => (await sharp(sbixRec(c1.get(ch.codePointAt(0))).subarray(8)).ensureAlpha().raw().toBuffer())));
const [mL, sL] = lumStats(letterBufs), [mD, sD] = lumStats(cut.map((c) => c.buf));
for (const c of cut) for (let i = 0; i < c.buf.length; i += 4) { const b = c.buf; const l = (0.2126 * b[i] + 0.7152 * b[i + 1] + 0.0722 * b[i + 2]) / 255; if (!l) continue;
  const k = Math.max(0, ((l - mD) * (sL / sD) + mL)) / l; for (let j = 0; j < 3; j++) b[i + j] = Math.min(255, Math.round(b[i + j] * k)); }
console.log(`светлота букв ${mL.toFixed(3)}±${sL.toFixed(3)}, цифр ${mD.toFixed(3)}±${sD.toFixed(3)} → как у букв`);

// картинка цифры d высотой h (уменьшение ланцошем) со скруглённой кромкой; ppem — для силы скругления
const digitPng = async (d, h, ppem) => { const c = cut[d], w = Math.max(1, Math.round((c.w * h) / c.h));
  const png = await sharp(c.buf, { raw: { width: c.w, height: c.h, channels: 4 } }).resize(w, h, { kernel: "lanczos3", fit: "fill" }).png().toBuffer();
  return { w, png: await roundGlyph(png, K, ppem) }; };
const gids = [..."0123456789–"].map((ch) => c1.get(ch.codePointAt(0)));
const upem = T("head").data.readUInt16BE(18), hm = Buffer.from(T("hmtx").data), newW440 = new Map();
const DASH = gids[10], capU = (301 * upem) / 440; // высота буквы с мехом (А в sbix 440) в единицах em
// тире: как прежнее на сайте — высота 43 % буквы, низ на 29 % над базовой линией; ширина — по пропорциям вырезки
const dashBox = (() => { const d = T("SVG ").data, lo = d.readUInt32BE(2), n = d.readUInt16BE(lo);
  for (let i = 0; i < n; i++) { const e = lo + 2 + 12 * i; if (d.readUInt16BE(e) !== DASH) continue;
    const txt = zlib.gunzipSync(d.subarray(lo + d.readUInt32BE(e + 4), lo + d.readUInt32BE(e + 4) + d.readUInt32BE(e + 8))).toString("utf8"), m = txt.match(/<image x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"/);
    const hU = 0.43 * capU, bottomU = 0.29 * capU;
    return { oldBottomU: -(Number(m[2]) + Number(m[4])), hU, bottomU, wU: (hU * cut[10].w) / cut[10].h }; } })();

// sbix 440: та же высота и привязка, новая ширина; ширина знака в hmtx — на разницу ширины картинки
{ const d = sb, numGlyphs = T("maxp").data.readUInt16BE(4), glyphs = [];
  for (let g = 0; g < numGlyphs; g++) { let rec = sbixRec(g); const di = gids.indexOf(g);
    if (di >= 0 && rec.length > 8) { const old = await sharp(rec.subarray(8)).metadata(), isDash = g === DASH;
      const { w, png } = await digitPng(di, isDash ? Math.round((dashBox.hU * 440) / upem) : old.height, 440);
      newW440.set(g, [old.width, w]); const hdr8 = Buffer.from(rec.subarray(0, 8));
      if (isDash) hdr8.writeInt16BE(hdr8.readInt16BE(2) + Math.round(((dashBox.bottomU - dashBox.oldBottomU) * 440) / upem), 2); // низ картинки — от низа контура
      rec = Buffer.concat([hdr8, png]);
      const adv = hm.readUInt16BE(4 * g); hm.writeUInt16BE(Math.round(adv + ((w - old.width) * upem) / 440), 4 * g); }
    glyphs.push(rec); }
  const hdr = Buffer.alloc(4 + 4 * (numGlyphs + 1)); hdr.writeUInt16BE(440, 0); hdr.writeUInt16BE(d.readUInt16BE(so + 2), 2);
  let off = hdr.length; glyphs.forEach((g, i) => { hdr.writeUInt32BE(off, 4 + 4 * i); off += g.length; }); hdr.writeUInt32BE(off, 4 + 4 * numGlyphs);
  const head = Buffer.alloc(12); head.writeUInt16BE(d.readUInt16BE(0), 0); head.writeUInt16BE(d.readUInt16BE(2), 2); head.writeUInt32BE(1, 4); head.writeUInt32BE(12, 8);
  T("sbix").data = Buffer.concat([head, hdr, ...glyphs]); T("hmtx").data = hm; }

// CBDT: малые метрики (высота, ширина, bearingX, bearingY, ширина знака) — новая ширина и ширина знака
{ const loc = Buffer.from(T("CBLC").data), cb = T("CBDT").data, parts = [cb.subarray(0, 4)]; let pos = 4;
  const b = 8, arr = loc.readUInt32BE(b), ppem = loc[b + 44], e = arr, first = loc.readUInt16BE(e), last = loc.readUInt16BE(e + 2), st = arr + loc.readUInt32BE(e + 4);
  if (loc.readUInt32BE(4) !== 1 || loc.readUInt32BE(b + 8) !== 1) throw new Error("ждали одну подтаблицу CBLC");
  const base = loc.readUInt32BE(st + 4); loc.writeUInt32BE(pos, st + 4);
  for (let g = 0; g <= last - first; g++) { const o0 = loc.readUInt32BE(st + 8 + 4 * g), o1 = loc.readUInt32BE(st + 8 + 4 * (g + 1)); let rec = cb.subarray(base + o0, base + o1); const di = gids.indexOf(first + g);
    if (di >= 0 && rec.length > 9) { const isDash = first + g === DASH, h = isDash ? Math.round((dashBox.hU * ppem) / upem) : rec[0], { w, png } = await digitPng(di, h, ppem), m = Buffer.from(rec.subarray(0, 9));
      m[4] = Math.max(0, m[4] + (w - m[1])); m[1] = w; m[0] = h; if (isDash) m.writeInt8(Math.round(((dashBox.bottomU + dashBox.hU) * ppem) / upem), 3); // bearingY — верх над линией
      m.writeUInt32BE(png.length, 5); rec = Buffer.concat([m, png]); }
    loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4), st + 8 + 4 * g); parts.push(rec); pos += rec.length; }
  loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4), st + 8 + 4 * (last - first + 1));
  T("CBDT").data = Buffer.concat(parts); T("CBLC").data = loc; }

// SVG: картинка той же высоты, ширина в единицах em — по пропорциям
{ const t = T("SVG "), d = t.data, lo = d.readUInt32BE(2), n = d.readUInt16BE(lo), docs = [];
  for (let i = 0; i < n; i++) { const e = lo + 2 + 12 * i, g = d.readUInt16BE(e), off = d.readUInt32BE(e + 4), len = d.readUInt32BE(e + 8); let doc = d.subarray(lo + off, lo + off + len); const di = gids.indexOf(g);
    if (di >= 0) { let txt = zlib.gunzipSync(doc).toString("utf8"); const m = txt.match(/<image x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)" xlink:href="data:image\/png;base64,([A-Za-z0-9+/=]+)"/);
      const old = await sharp(Buffer.from(m[5], "base64")).metadata(), isDash = g === DASH, hPx = isDash ? Math.round((dashBox.hU * old.height) / Number(m[4])) : old.height;
      const { w, png } = await digitPng(di, hPx, 440), hU = isDash ? dashBox.hU : Number(m[4]), wu = (hU * w) / hPx, y = isDash ? -(dashBox.bottomU + dashBox.hU) : Number(m[2]);
      txt = txt.replace(m[0], `<image x="${m[1]}" y="${y.toFixed(4)}" width="${wu.toFixed(4)}" height="${hU.toFixed(4)}" xlink:href="data:image/png;base64,${png.toString("base64")}"`);
      doc = zlib.gzipSync(Buffer.from(txt, "utf8"), { level: 9 }); }
    docs.push([g, d.readUInt16BE(e + 2), doc]); }
  const idx = Buffer.alloc(2 + 12 * n); idx.writeUInt16BE(n, 0); let off = idx.length;
  docs.forEach(([s, e2, doc], i) => { idx.writeUInt16BE(s, 2 + 12 * i); idx.writeUInt16BE(e2, 4 + 12 * i); idx.writeUInt32BE(off, 6 + 12 * i); idx.writeUInt32BE(doc.length, 10 + 12 * i); off += doc.length; });
  const head = Buffer.alloc(10); head.writeUInt32BE(10, 2); t.data = Buffer.concat([head, idx, ...docs.map((x) => x[2])]); }

fs.writeFileSync(out, writeWoff2(font));
console.log("ширина картинок 440 (было → стало):", [...newW440.values()].map(([a, b]) => `${a}→${b}`).join(" "), `· ${(fs.statSync(out).size / 1e6).toFixed(2)} МБ`);
