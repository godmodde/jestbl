// Минимальный WOFF2: чтение таблиц и обратная упаковка (glyf/loca/hmtx остаются в преобразованном виде как есть)
import zlib from "node:zlib";
const TAGS = "cmap,head,hhea,hmtx,maxp,name,OS/2,post,cvt ,fpgm,glyf,loca,prep,CFF ,VORG,EBDT,EBLC,gasp,hdmx,kern,LTSH,PCLT,VDMX,vhea,vmtx,BASE,GDEF,GPOS,GSUB,EBSC,JSTF,MATH,CBDT,CBLC,COLR,CPAL,SVG ,sbix,acnt,avar,bdat,bloc,bsln,cvar,fdsc,feat,fmtx,fvar,gvar,hsty,just,lcar,mort,morx,opbd,prop,trak,Zapf,Silf,Glat,Gloc,Feat,Sill".split(",");
const b128 = (buf, o) => { let v = 0; for (let i = 0; i < 5; i++) { const x = buf[o.p++]; v = v * 128 + (x & 127); if (!(x & 128)) return v; } throw new Error("b128"); };
const e128 = (v) => { const out = []; do { out.unshift(v & 127); v = Math.floor(v / 128); } while (v); return out.map((x, i) => (i < out.length - 1 ? x | 128 : x)); };
export function readWoff2(buf) {
  if (buf.toString("latin1", 0, 4) !== "wOF2") throw new Error("not woff2");
  const flavor = buf.readUInt32BE(4), numTables = buf.readUInt16BE(12), compLen = buf.readUInt32BE(20);
  const o = { p: 48 }, tables = [];
  for (let i = 0; i < numTables; i++) {
    const f = buf[o.p++], ti = f & 63, ver = f >> 6;
    const tag = ti === 63 ? buf.toString("latin1", o.p, (o.p += 4)) : TAGS[ti];
    const orig = b128(buf, o);
    const transformed = tag === "glyf" || tag === "loca" ? ver === 0 : ver !== 0;
    const tlen = transformed ? b128(buf, o) : orig;
    tables.push({ tag, ti, ver, orig, tlen, transformed });
  }
  const data = zlib.brotliDecompressSync(buf.subarray(o.p, o.p + compLen));
  let p = 0; for (const t of tables) { t.data = data.subarray(p, p + t.tlen); p += t.tlen; }
  if (p !== data.length) throw new Error(`stream ${data.length} != tables ${p}`);
  return { flavor, tables };
}
export function writeWoff2({ flavor, tables }) {
  const dir = []; for (const t of tables) {
    const tlen = t.transformed ? t.data.length : (t.orig = t.data.length);
    dir.push((t.ti === 63 ? 63 : TAGS.indexOf(t.tag)) | (t.ver << 6)); if (t.ti === 63) dir.push(...Buffer.from(t.tag, "latin1"));
    dir.push(...e128(t.orig)); if (t.transformed) dir.push(...e128(tlen));
  }
  const comp = zlib.brotliCompressSync(Buffer.concat(tables.map((t) => t.data)), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT } });
  const headLen = 48 + dir.length, pad = (n) => (n + 3) & ~3;
  const total = pad(headLen + comp.length), sfnt = 12 + 16 * tables.length + tables.reduce((s, t) => s + pad(t.orig), 0);
  const h = Buffer.alloc(48); h.write("wOF2", 0, "latin1"); h.writeUInt32BE(flavor, 4); h.writeUInt32BE(total, 8); h.writeUInt16BE(tables.length, 12);
  h.writeUInt32BE(sfnt, 16); h.writeUInt32BE(comp.length, 20); h.writeUInt16BE(1, 24);
  return Buffer.concat([h, Buffer.from(dir), comp, Buffer.alloc(total - headLen - comp.length)]);
}
