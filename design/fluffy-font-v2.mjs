// Пушистый шрифт для сайта из пакета заказчика v2 (fluffy-fonts-v2.zip, 2026-12-07): цифры и знаки — из v2, русские буквы — наши.
// Русские буквы в v2 те же, что в v1 (побайтно), без нашей чистки и скругления — берём их из текущего шрифта сайта
// (картинка 440 масштабируется под размер картинки v2 в каждой таблице). Новые знаки v2 (контуры Nunito Black в меху) скругляются так же.
// Остальные рисунки v2 (латиница, буквы с акцентами, редкие знаки) не нужны сайту: картинки удаляются (13,5 МБ → ≈4 МБ),
// а в @font-face — unicode-range только на оставленные знаки, остальное идёт запасным шрифтом. Малый страйк sbix 160 убран —
// Safari уменьшает 440 сам (≈0,3 МБ экономии).
// Запуск: node design/fluffy-font-v2.mjs <v2 FluffyPinkCaps.woff2> <текущий шрифт сайта .woff2> <выход.woff2>
//         OWN=1 node design/fluffy-font-v2.mjs <FluffyPastel.woff2> - <выход.woff2>  — буквы самого шрифта (Fluffy Pastel)
//         OWN=1 NOROUND=1 PALETTE=1 …  — без скругления кромки (подушечный Pastel Textile, 2026-12-10: края гладкие, скругление срезало бы строчку)
import fs from "node:fs";
import zlib from "node:zlib";
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";
import { readWoff2, writeWoff2 } from "./woff2-lite.mjs";
import { roundGlyph } from "./fluffy-round-glyph.mjs";
sharp.cache(false);

export const RU = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя";
export const SIGNS = "0123456789 \u00A0–—-.,:!?«»()%№₽…+·"; // что встречается в пушистых заголовках: числа, возраст «3–5», кавычки, знаки препинания
const K = 0.018;

function cmapOf(f) { const d = f.tables.find((t) => t.tag === "cmap").data, n = d.readUInt16BE(2), map = new Map();
  for (let i = 0; i < n; i++) { const off = d.readUInt32BE(4 + 8 * i + 4), fmt = d.readUInt16BE(off);
    if (fmt === 4) { const segX2 = d.readUInt16BE(off + 6), ends = off + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) { const e = d.readUInt16BE(ends + 2 * s), st = d.readUInt16BE(starts + 2 * s), dl = d.readInt16BE(deltas + 2 * s), ro = d.readUInt16BE(ranges + 2 * s);
        for (let c = st; c <= e && c !== 0xffff; c++) { let g; if (!ro) g = (c + dl) & 0xffff; else { g = d.readUInt16BE(ranges + 2 * s + ro + 2 * (c - st)); if (g) g = (g + dl) & 0xffff; } if (g) map.set(c, g); } } }
    if (fmt === 12) { const ng = d.readUInt32BE(off + 12); for (let k = 0; k < ng; k++) { const b = off + 16 + 12 * k, s0 = d.readUInt32BE(b), s1 = d.readUInt32BE(b + 4), g0 = d.readUInt32BE(b + 8); for (let c = s0; c <= s1; c++) map.set(c, g0 + c - s0); } } }
  return map; }

const [,, v2Path, curPath, out] = process.argv;
const v2 = readWoff2(fs.readFileSync(v2Path)), cur = process.env.OWN ? v2 : readWoff2(fs.readFileSync(curPath));
const T = (f, tag) => f.tables.find((t) => t.tag === tag);
const c2 = cmapOf(v2), c1 = cmapOf(cur), numGlyphs = T(v2, "maxp").data.readUInt16BE(4);
// gid v2 → откуда брать картинку: «ru» (наша буква по коду) или «sign» (свой рисунок v2 со скруглением)
const plan = new Map();
// OWN=1 — свои буквы шрифта (Fluffy Pastel, 2026-12-10): берутся из него же и скругляются, как знаки; текущий шрифт сайта не нужен
for (const ch of RU) { const g = c2.get(ch.codePointAt(0)); if (g && !plan.has(g)) plan.set(g, process.env.OWN ? { kind: "sign" } : { kind: "ru", cp: ch.toUpperCase().codePointAt(0) }); }
for (const ch of SIGNS) { const g = c2.get(ch.codePointAt(0)); if (g && !plan.has(g)) plan.set(g, { kind: "sign" }); }
// наши буквы: картинка 440 из sbix текущего шрифта
const sb1 = T(cur, "sbix").data, so440 = (() => { for (let s = 0; s < sb1.readUInt32BE(4); s++) { const so = sb1.readUInt32BE(8 + 4 * s); if (sb1.readUInt16BE(so) === 440) return so; } })();
const ours = (cp) => { const g = c1.get(cp), o0 = sb1.readUInt32BE(so440 + 4 + 4 * g), o1 = sb1.readUInt32BE(so440 + 4 + 4 * (g + 1)); return sb1.subarray(so440 + o0 + 8, so440 + o1); };
let nRu = 0, nSign = 0;
async function image(gid, png, ppem) {
  const p = plan.get(gid); if (!p) return null; // картинка не нужна сайту
  const { width, height } = await sharp(png).metadata();
  if (p.kind === "ru") { nRu++; const src = ours(p.cp), m = await sharp(src).metadata();
    return m.width === width && m.height === height ? Buffer.from(src) : sharp(src).resize(width, height, { kernel: "lanczos3", fit: "fill" }).png({ palette: true, colors: 256, quality: 100, effort: 10 }).toBuffer(); }
  nSign++;
  // без скругления: та же картинка. PALETTE=1 — палитра 256 цветов с дизерингом (у Pastel Textile 6,6 → 3,6 МБ; буква одного тона,
  // при увеличении ×3 отличий не видно); без PALETTE — пережатие без потерь (в sharp effort/quality/colours сами включают палитру).
  if (process.env.NOROUND) { const m = await sharp(png).metadata(); if (m.depth !== "uchar") return Buffer.from(png);
    const re = await sharp(png).png(process.env.PALETTE ? { palette: true, colors: 256, quality: 100, effort: 10, dither: 1 } : { compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
    return re.length < png.length ? re : Buffer.from(png); }
  return roundGlyph(png, K, ppem);
}

// sbix
{ const t = T(v2, "sbix"), d = t.data, ns = d.readUInt32BE(4), strikes = [];
  for (let s = 0; s < ns; s++) { const so = d.readUInt32BE(8 + 4 * s), ppem = d.readUInt16BE(so), glyphs = []; if (ppem !== 440) continue;
    for (let g = 0; g < numGlyphs; g++) { const o0 = d.readUInt32BE(so + 4 + 4 * g), o1 = d.readUInt32BE(so + 4 + 4 * (g + 1)); let rec = d.subarray(so + o0, so + o1);
      if (rec.length > 8 && rec.toString("latin1", 4, 8) === "png ") { const img = await image(g, rec.subarray(8), ppem); rec = img ? Buffer.concat([rec.subarray(0, 8), img]) : Buffer.alloc(0); }
      glyphs.push(rec); }
    const hdr = Buffer.alloc(4 + 4 * (numGlyphs + 1)); hdr.writeUInt16BE(ppem, 0); hdr.writeUInt16BE(d.readUInt16BE(so + 2), 2);
    let off = hdr.length; glyphs.forEach((g, i) => { hdr.writeUInt32BE(off, 4 + 4 * i); off += g.length; }); hdr.writeUInt32BE(off, 4 + 4 * numGlyphs);
    strikes.push(Buffer.concat([hdr, ...glyphs])); }
  const head = Buffer.alloc(8 + 4 * strikes.length); head.writeUInt16BE(d.readUInt16BE(0), 0); head.writeUInt16BE(d.readUInt16BE(2), 2); head.writeUInt32BE(strikes.length, 4);
  let off = head.length; strikes.forEach((s, i) => { head.writeUInt32BE(off, 8 + 4 * i); off += s.length; });
  t.data = Buffer.concat([head, ...strikes]); }

// CBDT/CBLC (индекс формата 1, картинки формата 17); глиф без картинки — пустой (смещения равны)
{ const loc = Buffer.from(T(v2, "CBLC").data), cb = T(v2, "CBDT").data, parts = [cb.subarray(0, 4)]; let pos = 4;
  for (let s = 0; s < loc.readUInt32BE(4); s++) { const b = 8 + 48 * s, arr = loc.readUInt32BE(b), nSub = loc.readUInt32BE(b + 8), ppem = loc[b + 44];
    for (let j = 0; j < nSub; j++) { const e = arr + 8 * j, first = loc.readUInt16BE(e), last = loc.readUInt16BE(e + 2), st = arr + loc.readUInt32BE(e + 4);
      if (loc.readUInt16BE(st) !== 1 || loc.readUInt16BE(st + 2) !== 17) throw new Error("CBLC: нужен индекс 1, картинки 17");
      const base = loc.readUInt32BE(st + 4); loc.writeUInt32BE(pos, st + 4);
      for (let g = 0; g <= last - first; g++) { const o0 = loc.readUInt32BE(st + 8 + 4 * g), o1 = loc.readUInt32BE(st + 8 + 4 * (g + 1)); let rec = cb.subarray(base + o0, base + o1);
        if (rec.length > 9) { const img = await image(first + g, rec.subarray(9, 9 + rec.readUInt32BE(5)), ppem);
          if (img) { const h = Buffer.from(rec.subarray(0, 9)); h.writeUInt32BE(img.length, 5); rec = Buffer.concat([h, img]); } else rec = Buffer.alloc(0); }
        loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4), st + 8 + 4 * g); parts.push(rec); pos += rec.length; }
      loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4), st + 8 + 4 * (last - first + 1)); } }
  T(v2, "CBDT").data = Buffer.concat(parts); T(v2, "CBLC").data = loc; }

// SVG: документы только для оставленных глифов
{ const t = T(v2, "SVG "), d = t.data, lo = d.readUInt32BE(2), n = d.readUInt16BE(lo), entries = [];
  for (let i = 0; i < n; i++) { const e = lo + 2 + 12 * i, s = d.readUInt16BE(e), e2 = d.readUInt16BE(e + 2), off = d.readUInt32BE(e + 4), len = d.readUInt32BE(e + 8);
    if (s !== e2) throw new Error("SVG: документ на несколько глифов не ожидался");
    if (!plan.has(s)) continue;
    const raw = d.subarray(lo + off, lo + off + len), gz = raw[0] === 0x1f && raw[1] === 0x8b; let txt = (gz ? zlib.gunzipSync(raw) : raw).toString("utf8");
    for (const m of [...txt.matchAll(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g)]) txt = txt.replace(m[1], (await image(s, Buffer.from(m[1], "base64"), 440)).toString("base64"));
    entries.push([s, gz ? zlib.gzipSync(Buffer.from(txt, "utf8"), { level: 9 }) : Buffer.from(txt, "utf8")]); }
  const idx = Buffer.alloc(2 + 12 * entries.length); idx.writeUInt16BE(entries.length, 0); let off = idx.length;
  entries.forEach(([g, doc], i) => { idx.writeUInt16BE(g, 2 + 12 * i); idx.writeUInt16BE(g, 4 + 12 * i); idx.writeUInt32BE(off, 6 + 12 * i); idx.writeUInt32BE(doc.length, 10 + 12 * i); off += doc.length; });
  const head = Buffer.alloc(10); head.writeUInt32BE(10, 2); t.data = Buffer.concat([head, idx, ...entries.map((x) => x[1])]); }

fs.writeFileSync(out, writeWoff2(v2));
const missing = [...SIGNS].filter((ch) => !c2.has(ch.codePointAt(0)));
console.log(`глифов на сайт: ${plan.size} (буквы — картинок ${nRu}, знаки — ${nSign}); нет в v2: ${JSON.stringify(missing.join(""))}; ${(fs.statSync(v2Path).size / 1e6).toFixed(1)} → ${(fs.statSync(out).size / 1e6).toFixed(2)} МБ`);
