// Светлота пушистых букв в одной полосе (заказчик 2026-12-10: «разница должна быть заметной, но уместной: без перегруза и без серой зоны,
// где элементы сливаются; нельзя терять качество»). У Fluffy Pastel светлота букв 0,61–0,80 (OKLab), а фон — масляный 0,95 и голубые
// плашки 0,88: светлые буквы (К, Н, Й, Ь, 5…) отличаются от плашки в 1,3 раза и сливаются. Буквам светлее MAXL светлота опускается
// до MAXL сдвигом L у каждого пикселя — оттенок, рисунок ворса и разрешение сохраняются (только цвет, без масштабирования).
// Сдвиг считается по средней светлоте плотного меха картинки 440 и тем же сдвигом применяется к CBDT и SVG той же буквы.
// Запуск: node design/fluffy-font-tone.mjs <вход.woff2> <выход.woff2> [MAXL=0.68]
import fs from "node:fs";
import zlib from "node:zlib";
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";
import { readWoff2, writeWoff2 } from "./woff2-lite.mjs";
sharp.cache(false);
const [,, src, out, MAXL = "0.68"] = process.argv;
const maxL = Number(MAXL), font = readWoff2(fs.readFileSync(src)), T = (tag) => font.tables.find((t) => t.tag === tag);

const lin = (c) => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const gam = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
const toOk = (r, g, b) => { [r, g, b] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const fromOk = (L, a, b) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(gam); };
const meanL = async (png) => { const { data } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); let L = 0, c = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 230) { L += toOk(data[i], data[i + 1], data[i + 2])[0]; c++; } return c ? L / c : maxL; };
const shift = async (png, dL) => { const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) { if (!data[i + 3]) continue; const [L, a, b] = toOk(data[i], data[i + 1], data[i + 2]); [data[i], data[i + 1], data[i + 2]] = fromOk(L + dL, a, b); }
  return sharp(data, { raw: info }).png({ palette: true, colors: 256, quality: 100, effort: 10 }).toBuffer(); };

// сдвиг по картинке 440 (sbix)
const sb = T("sbix").data, ns = sb.readUInt32BE(4), numGlyphs = T("maxp").data.readUInt16BE(4), dLs = new Map();
const so440 = [...Array(ns)].map((_, s) => sb.readUInt32BE(8 + 4 * s)).find((so) => sb.readUInt16BE(so) === 440);
for (let g = 0; g < numGlyphs; g++) { const o0 = sb.readUInt32BE(so440 + 4 + 4 * g), o1 = sb.readUInt32BE(so440 + 4 + 4 * (g + 1)); if (o1 - o0 <= 8) continue;
  const L = await meanL(sb.subarray(so440 + o0 + 8, so440 + o1)); if (L > maxL) dLs.set(g, maxL - L); }
// sbix
{ const strikes = [];
  for (let s = 0; s < ns; s++) { const so = sb.readUInt32BE(8 + 4 * s), glyphs = [];
    for (let g = 0; g < numGlyphs; g++) { const o0 = sb.readUInt32BE(so + 4 + 4 * g), o1 = sb.readUInt32BE(so + 4 + 4 * (g + 1)); let rec = sb.subarray(so + o0, so + o1);
      if (dLs.has(g) && rec.length > 8) rec = Buffer.concat([rec.subarray(0, 8), await shift(rec.subarray(8), dLs.get(g))]); glyphs.push(rec); }
    const hdr = Buffer.alloc(4 + 4 * (numGlyphs + 1)); hdr.writeUInt16BE(sb.readUInt16BE(so), 0); hdr.writeUInt16BE(sb.readUInt16BE(so + 2), 2);
    let off = hdr.length; glyphs.forEach((x, i) => { hdr.writeUInt32BE(off, 4 + 4 * i); off += x.length; }); hdr.writeUInt32BE(off, 4 + 4 * numGlyphs); strikes.push(Buffer.concat([hdr, ...glyphs])); }
  const head = Buffer.alloc(8 + 4 * ns); head.writeUInt16BE(sb.readUInt16BE(0), 0); head.writeUInt16BE(sb.readUInt16BE(2), 2); head.writeUInt32BE(ns, 4);
  let off = head.length; strikes.forEach((x, i) => { head.writeUInt32BE(off, 8 + 4 * i); off += x.length; }); T("sbix").data = Buffer.concat([head, ...strikes]); }
// CBDT (индекс 1, картинки 17)
{ const loc = Buffer.from(T("CBLC").data), cb = T("CBDT").data, parts = [cb.subarray(0, 4)]; let pos = 4;
  for (let s = 0; s < loc.readUInt32BE(4); s++) { const b = 8 + 48 * s, arr = loc.readUInt32BE(b), nSub = loc.readUInt32BE(b + 8);
    for (let j = 0; j < nSub; j++) { const e = arr + 8 * j, first = loc.readUInt16BE(e), last = loc.readUInt16BE(e + 2), st = arr + loc.readUInt32BE(e + 4), base = loc.readUInt32BE(st + 4); loc.writeUInt32BE(pos, st + 4);
      for (let i = 0; i <= last - first; i++) { const o0 = loc.readUInt32BE(st + 8 + 4 * i), o1 = loc.readUInt32BE(st + 8 + 4 * (i + 1)); let rec = cb.subarray(base + o0, base + o1);
        if (dLs.has(first + i) && rec.length > 9) { const png = await shift(rec.subarray(9, 9 + rec.readUInt32BE(5)), dLs.get(first + i)), m = Buffer.from(rec.subarray(0, 9)); m.writeUInt32BE(png.length, 5); rec = Buffer.concat([m, png]); }
        loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4), st + 8 + 4 * i); parts.push(rec); pos += rec.length; }
      loc.writeUInt32BE(pos - loc.readUInt32BE(st + 4), st + 8 + 4 * (last - first + 1)); } }
  T("CBDT").data = Buffer.concat(parts); T("CBLC").data = loc; }
// SVG
{ const t = T("SVG "), d = t.data, lo = d.readUInt32BE(2), n = d.readUInt16BE(lo), docs = [];
  for (let i = 0; i < n; i++) { const e = lo + 2 + 12 * i, g = d.readUInt16BE(e); let doc = d.subarray(lo + d.readUInt32BE(e + 4), lo + d.readUInt32BE(e + 4) + d.readUInt32BE(e + 8));
    if (dLs.has(g)) { let txt = zlib.gunzipSync(doc).toString("utf8"); const m = txt.match(/base64,([A-Za-z0-9+/=]+)/); txt = txt.replace(m[1], (await shift(Buffer.from(m[1], "base64"), dLs.get(g))).toString("base64")); doc = zlib.gzipSync(Buffer.from(txt, "utf8"), { level: 9 }); }
    docs.push([g, d.readUInt16BE(e + 2), doc]); }
  const idx = Buffer.alloc(2 + 12 * n); idx.writeUInt16BE(n, 0); let off = idx.length;
  docs.forEach(([s0, e2, doc], i) => { idx.writeUInt16BE(s0, 2 + 12 * i); idx.writeUInt16BE(e2, 4 + 12 * i); idx.writeUInt32BE(off, 6 + 12 * i); idx.writeUInt32BE(doc.length, 10 + 12 * i); off += doc.length; });
  const head = Buffer.alloc(10); head.writeUInt32BE(10, 2); t.data = Buffer.concat([head, idx, ...docs.map((x) => x[2])]); }
fs.writeFileSync(out, writeWoff2(font));
console.log(`затемнено букв: ${dLs.size} (сдвиг ${Math.min(...dLs.values()).toFixed(3)}…${Math.max(...dLs.values()).toFixed(3)}), ${(fs.statSync(out).size / 1e6).toFixed(2)} МБ`);
