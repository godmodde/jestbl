// Скругление контура пушистого шрифта (заказчик 2026-12-07: «скругли края, чтобы волосинки не выпирали, для аккуратного вида»).
// Вход — почищенный Fluffy Pink Caps (design/fluffy-font-fix.py), выход — тот же шрифт, у букв гладкий скруглённый контур без торчащих прядей.
// Буквы — PNG внутри шрифта в трёх таблицах: sbix 160 и 440 (Safari), CBDT 120 (Chrome), SVG (Firefox, ≈440 px на em).
// Сила скругления K — доля em (радиус размытия силуэта = K × ppem): одинакова во всех таблицах. Просветы букв сохраняют размер.
// Запуск: node design/fluffy-font-round.mjs <вход.woff2> <выход.woff2> [K=0.018]
import fs from "node:fs";
import zlib from "node:zlib";
import { readWoff2, writeWoff2 } from "./woff2-lite.mjs";
import { roundGlyph } from "./fluffy-round-glyph.mjs";

const [,, src, out, K = "0.018"] = process.argv;
const k = Number(K), font = readWoff2(fs.readFileSync(src)), T = (tag) => font.tables.find((t) => t.tag === tag);
const numGlyphs = T("maxp").data.readUInt16BE(4);
let count = 0;
const round = async (png, ppem) => { count++; return roundGlyph(png, k, ppem); };

// sbix: заголовок, смещения страйков; в страйке ppem, ppi, смещения глифов, глиф = originX, originY, тип, данные
{ const t = T("sbix"), d = t.data, ns = d.readUInt32BE(4), strikes = [];
  for (let s = 0; s < ns; s++) {
    const so = d.readUInt32BE(8 + 4 * s), ppem = d.readUInt16BE(so), ppi = d.readUInt16BE(so + 2), glyphs = [];
    for (let g = 0; g < numGlyphs; g++) {
      const o0 = d.readUInt32BE(so + 4 + 4 * g), o1 = d.readUInt32BE(so + 4 + 4 * (g + 1)); let rec = d.subarray(so + o0, so + o1);
      if (rec.length > 8 && rec.toString("latin1", 4, 8) === "png ") rec = Buffer.concat([rec.subarray(0, 8), await round(rec.subarray(8), ppem)]);
      glyphs.push(rec);
    }
    const hdr = Buffer.alloc(4 + 4 * (numGlyphs + 1)); hdr.writeUInt16BE(ppem, 0); hdr.writeUInt16BE(ppi, 2);
    let off = hdr.length; glyphs.forEach((g, i) => { hdr.writeUInt32BE(off, 4 + 4 * i); off += g.length; }); hdr.writeUInt32BE(off, 4 + 4 * numGlyphs);
    strikes.push(Buffer.concat([hdr, ...glyphs]));
  }
  const head = Buffer.alloc(8 + 4 * ns); head.writeUInt16BE(d.readUInt16BE(0), 0); head.writeUInt16BE(d.readUInt16BE(2), 2); head.writeUInt32BE(ns, 4);
  let off = head.length; strikes.forEach((s, i) => { head.writeUInt32BE(off, 8 + 4 * i); off += s.length; });
  t.data = Buffer.concat([head, ...strikes]); }

// CBDT/CBLC: подтаблицы индекса формата 1 (смещения u32), картинки формата 17 (малые метрики, длина, PNG)
{ const loc = Buffer.from(T("CBLC").data), cb = T("CBDT").data, parts = [cb.subarray(0, 4)]; let pos = 4;
  const nSizes = loc.readUInt32BE(4);
  for (let s = 0; s < nSizes; s++) {
    const b = 8 + 48 * s, arr = loc.readUInt32BE(b), nSub = loc.readUInt32BE(b + 8), ppem = loc[b + 44];
    for (let j = 0; j < nSub; j++) {
      const e = arr + 8 * j, first = loc.readUInt16BE(e), last = loc.readUInt16BE(e + 2), st = arr + loc.readUInt32BE(e + 4);
      const fmt = loc.readUInt16BE(st), img = loc.readUInt16BE(st + 2), base = loc.readUInt32BE(st + 4);
      if (fmt !== 1 || img !== 17) throw new Error(`CBLC: формат индекса ${fmt}, картинки ${img} не поддержан`);
      loc.writeUInt32BE(pos, st + 4);
      for (let g = 0; g <= last - first; g++) {
        const o0 = loc.readUInt32BE(st + 8 + 4 * g), o1 = loc.readUInt32BE(st + 8 + 4 * (g + 1)); let rec = cb.subarray(base + o0, base + o1);
        if (rec.length > 9) { const png = await round(rec.subarray(9, 9 + rec.readUInt32BE(5)), ppem), h = Buffer.from(rec.subarray(0, 9)); h.writeUInt32BE(png.length, 5); rec = Buffer.concat([h, png]); }
        loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4) + 0, st + 8 + 4 * g); parts.push(rec); pos += rec.length;
      }
      loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4), st + 8 + 4 * (last - first + 1));
    }
  }
  T("CBDT").data = Buffer.concat(parts); T("CBLC").data = loc; }

// SVG: список документов (gzip), в документе картинка буквы base64 PNG; ≈440 px на em
{ const t = T("SVG "), d = t.data, lo = d.readUInt32BE(2), n = d.readUInt16BE(lo), docs = new Map(), entries = [];
  for (let i = 0; i < n; i++) {
    const e = lo + 2 + 12 * i, off = d.readUInt32BE(e + 4), len = d.readUInt32BE(e + 8);
    if (!docs.has(off)) {
      const raw = d.subarray(lo + off, lo + off + len), gz = raw[0] === 0x1f && raw[1] === 0x8b; let txt = (gz ? zlib.gunzipSync(raw) : raw).toString("utf8");
      const imgs = [...txt.matchAll(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g)];
      for (const m of imgs) txt = txt.replace(m[1], (await round(Buffer.from(m[1], "base64"), 440)).toString("base64"));
      docs.set(off, gz ? zlib.gzipSync(Buffer.from(txt, "utf8"), { level: 9 }) : Buffer.from(txt, "utf8"));
    }
    entries.push([d.readUInt16BE(e), d.readUInt16BE(e + 2), off]);
  }
  const order = [...docs.keys()], idx = Buffer.alloc(2 + 12 * n); idx.writeUInt16BE(n, 0);
  let off = idx.length; const newOff = new Map(order.map((o) => { const r = [o, off]; off += docs.get(o).length; return r; }));
  entries.forEach(([s, e2, o], i) => { idx.writeUInt16BE(s, 2 + 12 * i); idx.writeUInt16BE(e2, 4 + 12 * i); idx.writeUInt32BE(newOff.get(o), 6 + 12 * i); idx.writeUInt32BE(docs.get(o).length, 10 + 12 * i); });
  const head = Buffer.alloc(10); head.writeUInt16BE(0, 0); head.writeUInt32BE(10, 2);
  t.data = Buffer.concat([head, idx, ...order.map((o) => docs.get(o))]); }

fs.writeFileSync(out, writeWoff2(font));
console.log(`скруглено картинок: ${count}, ${(fs.statSync(src).size / 1e6).toFixed(2)} → ${(fs.statSync(out).size / 1e6).toFixed(2)} МБ`);
