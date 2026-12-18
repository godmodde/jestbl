// Режет листы заказчика из fluffy/ (2026-11-19) на элементы для варианта 3 «Плюш»:
//   шрифт.webp → public/plush/abc/01…33-{0..3}.webp (заглавные А–Я в четырёх тонах) + размеры в lib/plush-abc.ts;
//   logo/Розовые пушистые UI-формы.png (плашки в нужных пропорциях, 2026-11-19) → public/plush/{frame,card,wide,circle}-a…d.webp.
// Материал розовый — перекрашиваем в палитру варианта 3 (заказчик 2026-11-19: «адаптируй под палитру сайта»): ворс и свет остаются, меняется тон.
// Буквы касаются мехом: у каждой — «ядро» (пиксели дальше R от прозрачного), остальной мех достаётся ближайшему ядру.
// Запуск: node design/fluffy-cut.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";

const ROOT = "/home/coder/novi/project/gluhonemye/";
const ABC = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ";
const ROWS = [9, 9, 9, 6];
// Тона плашек — пастель варианта 3 (--plush-a…d в globals.css); буквы — глубже, чтобы заголовки читались на бумаге.
const TONES = { a: "#E8B9C8", b: "#AFCBE6", c: "#CDB8DC", d: "#F1DE9C" };
// 4, 5, 6 — глубже, для пушистых заголовков и чисел на розовой, голубой и сиреневой карточке (контраст с плашкой от 3:1).
const INKS = ["#E25A98", "#1494DF", "#9867E1", "#E39420", "#A82362", "#0C67B5", "#5F319D"]; // 2026-12-07: ярче, мёд вместо сливы (цифры 34–44 перекрашены этим recolor)

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
function hsl2rgb(h, s, l) { const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [f(0), f(8), f(4)].map((x) => Math.round(x * 255)); }
// Перекраска: тон — целевой, насыщенность и светлота сдвигаются так, чтобы среднее по меху совпало с целевым цветом.
function recolor(raw, target) {
  const [th, ts, tl] = rgb2hsl(...hex(target));
  let n = 0, ms = 0, ml = 0;
  for (let i = 0; i < raw.length; i += 4) if (raw[i + 3] > 200) { const [, s, l] = rgb2hsl(raw[i], raw[i + 1], raw[i + 2]); ms += s; ml += l; n++; }
  ms /= n; ml /= n;
  const out = Buffer.from(raw);
  for (let i = 0; i < out.length; i += 4) {
    if (!out[i + 3]) continue;
    const [, s, l] = rgb2hsl(out[i], out[i + 1], out[i + 2]);
    [out[i], out[i + 1], out[i + 2]] = hsl2rgb(th, Math.min(1, (s * ts) / ms), Math.min(0.97, Math.max(0.03, l + tl - ml)));
  }
  return out;
}
mkdirSync(ROOT + "public/plush/abc", { recursive: true });

async function load(f) {
  const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, W: info.width, H: info.height };
}
// Расстояние (шахматное) до ближайшего пикселя с альфой ≤ th — два прохода.
function distance({ data, W, H }, th) {
  const d = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) d[i] = data[i * 4 + 3] > th ? 1e9 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue; d[i] = Math.min(d[i], x ? d[i - 1] + 1 : 1, y ? d[i - W] + 1 : 1); }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue; d[i] = Math.min(d[i], x < W - 1 ? d[i + 1] + 1 : 1, y < H - 1 ? d[i + W] + 1 : 1); }
  return d;
}
// Связные области (4-связность) по условию.
function components(W, H, test) {
  const lab = new Int32Array(W * H).fill(-1), out = [];
  for (let p = 0; p < W * H; p++) {
    if (lab[p] !== -1 || !test(p)) continue;
    const id = out.length, st = [p]; lab[p] = id;
    let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0, sx = 0, sy = 0;
    while (st.length) {
      const q = st.pop(), x = q % W, y = (q / W) | 0; n++; sx += x; sy += y;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const r of [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, q - W, q + W]) if (r >= 0 && r < W * H && lab[r] === -1 && test(r)) { lab[r] = id; st.push(r); }
    }
    out.push({ id, n, x0, x1, y0, y1, cx: sx / n, cy: sy / n });
  }
  return { lab, out };
}
async function save(img, box, keep, files, height, floor = 0, post = null, sharpen = false) {
  const { data, W } = img, w = box.x1 - box.x0 + 1, h = box.y1 - box.y0 + 1, buf = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((box.y0 + y) * W + box.x0 + x) * 4, d = (y * w + x) * 4;
    if (!keep(s / 4)) continue;
    buf[d] = data[s]; buf[d + 1] = data[s + 1]; buf[d + 2] = data[s + 2];
    buf[d + 3] = floor ? Math.max(0, Math.round(((data[s + 3] - floor) / (255 - floor)) * 255)) : data[s + 3];
  }
  const t = await sharp(buf, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer().then((b) => sharp(b).trim({ threshold: 6 }).toBuffer({ resolveWithObject: true }));
  let src = t.data;
  if (post) { const raw = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const p = post(raw.data, raw.info); src = await sharp(p.data, { raw: p.info }).png().toBuffer(); }
  // Увеличение — ланцошем с лёгкой резкостью: на ретине браузер иначе тянет маленький файл сам и мылит ворс.
  let rs = sharp(src).resize({ height, kernel: "lanczos3" });
  if (sharpen) rs = rs.sharpen({ sigma: 0.7, m1: 0.6, m2: 1.4 });
  const r = await rs.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const [file, color] of Object.entries(files)) {
    // Буквы и цифры — без потерь (заказчик 2026-11-20); плашки — с лёгким сжатием, они крупные.
    const opts = file.includes("/plush/abc/") ? { lossless: true, effort: 6 } : { quality: sharpen ? 90 : 86, alphaQuality: 92 };
    await sharp(recolor(r.data, color), { raw: r.info }).webp(opts).toFile(file);
  }
  return r.info;
}

// ── Шрифт: буквы А–Я (fluffy/шрифт.webp) и цифры 0–9 (fluffy/Пушистые розовые цифры 0–9.webp, 2026-11-19; PNG-оригиналы — в archive/) ──
// Нарезка листа: ядра знаков → ряды → знаки; кегль один: высота прописной (у цифр — высота цифры) → 200 px.
async function cutSheet(file, chars, rowsN, first) {
  const ROWS = rowsN, ABC = chars;
  const img = await load(file), { W, H } = img;
  const dist = distance(img, 128);
  const R = 16;
  const { lab, out } = components(W, H, (p) => dist[p] > R);
  const big = out.filter((c) => c.n > 60);
  // Ряды — по центрам крупных ядер.
  const ys = big.filter((c) => c.n > 3000).map((c) => c.cy).sort((a, b) => a - b), rows = [];
  for (const y of ys) { const g = rows.find((r) => Math.abs(r.y - y) < 90); if (g) { g.y = (g.y * g.k + y) / (g.k + 1); g.k++; } else rows.push({ y, k: 1 }); }
  rows.sort((a, b) => a.y - b.y);
  if (rows.length !== ROWS.length) throw new Error("рядов " + rows.length);
  const byRow = rows.map(() => []);
  for (const c of big) byRow[rows.reduce((m, r, i) => (Math.abs(r.y - c.cy) < Math.abs(rows[m].y - c.cy) ? i : m), 0)].push(c);
  const letters = [];
  byRow.forEach((rc, ri) => {
    let g = rc.sort((a, b) => a.cx - b.cx).map((c) => ({ ids: [c.id], x0: c.x0, x1: c.x1 }));
    while (g.length > ROWS[ri]) { // ядра одной буквы (точки Ё, краткая Й, части Ы) — сливаем ближайшие по горизонтали
      let k = 0, best = Infinity;
      for (let i = 0; i < g.length - 1; i++) { const gap = g[i + 1].x0 - g[i].x1; if (gap < best) { best = gap; k = i; } }
      g.splice(k, 2, { ids: [...g[k].ids, ...g[k + 1].ids], x0: Math.min(g[k].x0, g[k + 1].x0), x1: Math.max(g[k].x1, g[k + 1].x1) });
    }
    if (g.length !== ROWS[ri]) throw new Error(`ряд ${ri + 1}: ${g.length} из ${ROWS[ri]}`);
    letters.push(...g);
  });
  // Мех — ближайшему ядру: поиск в ширину от всех ядер по непрозрачным пикселям.
  const owner = new Int32Array(W * H).fill(-1), q = new Int32Array(W * H); let qh = 0, qt = 0;
  const letterOf = new Map(); letters.forEach((L, i) => L.ids.forEach((id) => letterOf.set(id, i)));
  for (let p = 0; p < W * H; p++) if (lab[p] >= 0 && letterOf.has(lab[p])) { owner[p] = letterOf.get(lab[p]); q[qt++] = p; }
  while (qh < qt) {
    const p = q[qh++], x = p % W;
    for (const r of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (r >= 0 && r < W * H && owner[r] === -1 && img.data[r * 4 + 3] > 0) { owner[r] = owner[p]; q[qt++] = r; }
  }
  const box = letters.map(() => ({ x0: W, x1: 0, y0: H, y1: 0 }));
  for (let p = 0; p < W * H; p++) { const o = owner[p]; if (o < 0 || img.data[p * 4 + 3] < 24) continue; const x = p % W, y = (p / W) | 0, b = box[o]; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; }
  // Общий кегль и линия строки: у Ё/Й знаки выходят выше, у Д/Ц/Щ хвост ниже линии — масштаб один для всех.
  const med = (xs) => xs.slice().sort((p, q) => p - q)[xs.length >> 1];
  let k = 0; const base = [], cap = [];
  ROWS.forEach((n) => { const bs = box.slice(k, k + n); base.push(...bs.map(() => med(bs.map((b) => b.y1)))); cap.push(med(bs.map((b) => b.y1 - b.y0))); k += n; });
  const capH = med(cap), scale = 200 / capH;
  const metrics = [];
  for (const [i, b] of box.entries()) {
    const h = Math.round((b.y1 - b.y0 + 1) * scale);
    // Все четыре тона: в слове цвет идёт по порядку букв, соседние не совпадают.
    const info = await save(img, b, (p) => owner[p] === i, Object.fromEntries(INKS.map((c, t) => [`${ROOT}public/plush/abc/${String(first + i).padStart(2, "0")}-${t}.webp`, c])), h);
    let d = b.y1 - base[i]; if (Math.abs(d) < 8) d = 0; // шум меха — не хвост
    metrics.push(`[${Math.round((info.width / 200) * 100)}, ${Math.round((info.height / 200) * 100)}, ${Math.round(d * scale / 2)}]`);
    process.stdout.write(`${ABC[i]}:${letters[i].ids.length} `);
  }
  console.log();
  return { metrics, img, box, owner, scale };
}


const letters = await cutSheet(ROOT + "fluffy/шрифт.webp", ABC, ROWS, 1);
const DIGITS = "0123456789";
const digits = await cutSheet(ROOT + "fluffy/Пушистые розовые цифры 0–9.webp", DIGITS, [5, 5], ABC.length + 1);

// Тире «–»: пушистого тире на листе нет — собираем из верхней перекладины «7»: её левая половина с круглым концом
// и зеркальная копия (у правой половины перекладина уходит в диагональ). Ставится на середину высоты цифры.
{
  const { img, box, owner, scale } = digits, i7 = 7, b = box[i7], W = img.W;
  const widthAt = (y) => { let n = 0; for (let x = b.x0; x <= b.x1; x++) if (owner[y * W + x] === i7 && img.data[(y * W + x) * 4 + 3] > 128) n++; return n; };
  // Сверху вниз: пропускаем ворс над перекладиной, затем идём по ней, пока она шире 70% знака.
  const wide = (y) => widthAt(y) > (b.x1 - b.x0) * 0.7;
  let top = b.y0; while (top < b.y1 && !wide(top)) top++;
  let bot = top; while (bot < b.y1 && wide(bot)) bot++;
  const pad = Math.round((bot - top) * 0.3), y0 = Math.max(b.y0, top - pad), y1 = bot + pad;
  const half = Math.round((b.x1 - b.x0) * 0.4), h = y1 - y0 + 1, w = half * 2, data = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < half; x++) {
    const sx = b.x0 + x, sy = y0 + y, s = (sy * W + sx) * 4;
    if (owner[sy * W + sx] !== i7) continue;
    // У нижнего края перекладины не берём пиксели, принадлежащие ножке (ниже bot), — их нет в левой части.
    for (const dx of [x, w - 1 - x]) { const d = (y * w + dx) * 4; data[d] = img.data[s]; data[d + 1] = img.data[s + 1]; data[d + 2] = img.data[s + 2]; data[d + 3] = img.data[s + 3]; }
  }
  const n = ABC.length + DIGITS.length + 1, dh = Math.round(h * scale);
  const info = await save({ data, W: w }, { x0: 0, x1: w - 1, y0: 0, y1: h - 1 }, () => true, Object.fromEntries(INKS.map((c, t) => [`${ROOT}public/plush/abc/${n}-${t}.webp`, c])), dh);
  const hh = Math.round((info.height / 200) * 100);
  digits.metrics.push(`[${Math.round((info.width / 200) * 100)}, ${hh}, ${-Math.round((100 - hh) / 2)}]`);
  console.log("тире", `${info.width}x${info.height}`);
}

writeFileSync(ROOT + "lib/plush-abc.ts", `// Создан design/fluffy-cut.mjs — не править руками.\n// Пушистые знаки варианта 3: public/plush/abc/NN-{тон 0…${INKS.length - 1}}.webp — буквы А–Я, цифры 0–9, тире.\n// На знак — [ширина, высота, ниже линии] в процентах высоты прописной (минус — выше линии).\nexport const PLUSH_ABC = "${ABC}${DIGITS}–";\nexport const PLUSH_ABC_M: [number, number, number][] = [${[...letters.metrics, ...digits.metrics].join(", ")}];\n`);

// Рамку шире — не растягивая: в середину вставляем полосу настоящего меха (левая часть + правая часть со сдвигом),
// шов — плавный переход 30 px в центре вставки. Окно рамки по центру прозрачное, вставка его просто расширяет.
function widen(data, { width: w, height: h, channels }, target) {
  const ins = target - w, mid = w >> 1, F = 30, a = mid + (ins >> 1) - F / 2, out = Buffer.alloc(target * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < target; x++) {
    const A = x < w ? x : w - 1, B = x - ins >= 0 ? x - ins : 0;
    const k = x < a ? 0 : x >= a + F ? 1 : (x - a) / F; // 0 — левая копия, 1 — правая
    const ia = (y * w + A) * channels, ib = (y * w + B) * channels, o = (y * target + x) * 4;
    for (let c = 0; c < 4; c++) out[o + c] = Math.round(data[ia + c] * (1 - k) + data[ib + c] * k);
  }
  return { data: out, info: { width: target, height: h, channels: 4 } };
}

// ── Плашки ── лист в нужных пропорциях: рамка для видео, карточка «Мемори», круг, широкая карточка.
// Ядро — плотная часть формы, остальное (мех по краю) — ближайшему ядру.
{
  const img = await load(ROOT + "logo/Розовые пушистые UI-формы.png"), { W, H } = img;
  const { lab, out } = components(W, H, (p) => img.data[p * 4 + 3] > 235);
  const owner = new Int32Array(W * H).fill(-1), q = new Int32Array(W * H); let qh = 0, qt = 0;
  for (let p = 0; p < W * H; p++) if (lab[p] >= 0) { owner[p] = lab[p]; q[qt++] = p; }
  while (qh < qt) {
    const p = q[qh++], x = p % W;
    for (const r of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (r >= 0 && r < W * H && owner[r] === -1 && img.data[r * 4 + 3] > 0) { owner[r] = owner[p]; q[qt++] = r; }
  }
  // [x, y] — где форма на листе; высота файла; рамку расширяем до 5:6 (кадр знака — 5:6).
  // Высота файла — с запасом под ретину (карточки до ~450 CSS px → ×2); исходник листа меньше — увеличиваем аккуратно.
  const pick = { frame: [46, 65, 1300, 5 / 6], card: [724, 74, 900], wide: [722, 554, 760], circle: [1141, 127, 240] };
  for (const [name, [x, y, h, ratio]] of Object.entries(pick)) {
    const c = out.filter((c) => c.n > 5000).find((c) => Math.abs(c.x0 - x) < 14 && Math.abs(c.y0 - y) < 14);
    if (!c) throw new Error("нет формы " + name);
    const m = 18, b = { x0: Math.max(0, c.x0 - m), x1: Math.min(W - 1, c.x1 + m), y0: Math.max(0, c.y0 - m), y1: Math.min(H - 1, c.y1 + m) };
    const files = Object.fromEntries(Object.entries(TONES).map(([t, color]) => [`${ROOT}public/plush/${name}-${t}.webp`, color]));
    const post = ratio ? (data, info) => widen(data, info, Math.round(info.height * ratio)) : null;
    const info = await save(img, b, (p) => owner[p] === c.id, files, h, 40, post, h > c.y1 - c.y0);
    console.log(name, `${info.width}x${info.height}`, (info.width / info.height).toFixed(3));
  }
}
