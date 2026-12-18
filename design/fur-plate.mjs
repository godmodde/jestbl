// Мягкая пушистая плашка без глянца (заказчик 2026-11-30: «хочется потрогать, без ощущения спрессованной текстуры»).
// Мех рисуется волосками на canvas в Chromium: тёмный подшёрсток → пучки в 3 слоя (основание темнее, кончики светлее,
// волоски сходятся к кончику пучка) → пушистая кромка, ломающая контур. Объём — как у подушки: края темнее, верх светлее; блеска нет.
// Тело — ровно карточка блока «Обучения» (392×445, угол 28 px) при 2x; кромка выходит за край на поле F: в CSS ::before
// растягивают на inset: -2.247% -2.551% (поле M). Запуск: node design/fur-plate.mjs <выход.webp> <тон: pink|blue|lilac|yellow> [seed]
import { chromium } from "/home/coder/novi/project/gluhonemye/node_modules/@playwright/test/index.mjs";
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";

const [,, out, tone = "pink", seed = "7"] = process.argv;
const TONES = { pink: [340, 0.58, 0.79], blue: [210, 0.55, 0.78], lilac: [275, 0.4, 0.79], yellow: [45, 0.75, 0.78] }; // H, S, L основы
const b = await chromium.launch({ args: ["--disable-gpu"] });
const p = await b.newPage();
const url = await p.evaluate(([[H0, S0, L0], seed]) => {
  // Карточка 392×445 при 2x, угол 28 px (как у «Для взрослых»). Тело меха утоплено на T, кромка выходит на столько же наружу —
  // пушистый контур идёт по краю карточки, угол тела + кромка = 56 px. Поле M — под самые длинные волоски.
  const BW = 784, BH = 890, M = 20, T = 14, R = 56 - T + 8, W = BW + 2 * M, H = BH + 2 * M, F = M + T;
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.lineCap = "round";
  let s = seed >>> 0; const rnd = () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cx = W / 2, cy = H / 2, hw = W / 2 - F, hh = H / 2 - F;
  const sdf = (x, y) => { const qx = Math.abs(x - cx) - (hw - R), qy = Math.abs(y - cy) - (hh - R); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - R; };
  const nrm = (x, y) => { const gx = sdf(x + 1, y) - sdf(x - 1, y), gy = sdf(x, y + 1) - sdf(x, y - 1), l = Math.hypot(gx, gy) || 1; return [gx / l, gy / l]; };
  // Поле направлений: мех лежит мягко вниз, с пологими волнами (без завихрений — они читались как ковёр)
  const field = (x, y) => Math.PI / 2 + 0.35 * Math.sin(x * 0.009 + Math.sin(y * 0.006) * 1.5) + 0.2 * Math.sin(y * 0.013 - x * 0.005);
  const hsl = (h, sat, l, a) => `hsla(${h},${Math.round(sat * 100)}%,${Math.round(Math.min(0.97, Math.max(0.2, l)) * 100)}%,${a})`;
  // Освещение подушки (рассеянное, без блика): у края темнее, верх-слева светлее, низ-справа в тени; пологая волна светлоты — живой мех
  const shade = (x, y) => {
    const d = sdf(x, y), h = Math.min(1, Math.max(0, -d / 110)), [nx, ny] = nrm(x, y), e = 1 - Math.sqrt(h);
    return e * (0.1 * -(nx * 0.4 + ny * 0.9) - 0.09) + 0.05 * (0.5 - y / H) - 0.03 * (x / W - 0.5)
      + 0.025 * Math.sin(x * 0.021 + Math.sin(y * 0.017) * 2) * Math.sin(y * 0.019 + x * 0.004);
  };
  const dirAt = (x, y, spread) => {
    const d = sdf(x, y), w = Math.min(1, Math.max(0, 1 + d / 55)), [nx, ny] = nrm(x, y), a = field(x, y) + (rnd() - 0.5) * spread;
    const vx = Math.cos(a) * (1 - w * 0.8) + nx * w * 0.8, vy = Math.sin(a) * (1 - w * 0.8) + ny * w * 0.8, l = Math.hypot(vx, vy) || 1;
    return [vx / l, vy / l];
  };
  let ctx = g;
  const hair = (x0, y0, x1, y1, bend, w, c0, c1) => {
    const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend;
    const hx = (x0 + 2 * mx + x1) / 4, hy = (y0 + 2 * my + y1) / 4;
    ctx.lineWidth = w; ctx.strokeStyle = c0; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + mx) / 2, (y0 + my) / 2, hx, hy); ctx.stroke();
    ctx.lineWidth = w * 0.7; ctx.strokeStyle = c1; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((mx + x1) / 2, (my + y1) / 2, x1, y1); ctx.stroke();
  };
  const inside = (pad) => { for (;;) { const x = F + rnd() * (W - 2 * F), y = F + rnd() * (H - 2 * F); if (sdf(x, y) < -pad) return [x, y]; } };
  const edge = (lo, hi) => { for (;;) { const x = rnd() * W, y = rnd() * H, d = sdf(x, y); if (d < -lo && d > -hi) return [x, y]; } };

  // 1. Подшёрсток — ровная заливка тоном чуть темнее основы
  g.fillStyle = hsl(H0, S0, L0 - 0.11, 1); g.beginPath(); g.roundRect(F + 8, F + 8, W - 2 * F - 16, H - 2 * F - 16, R - 8); g.fill();
  // 2. Пушистая кромка — под основным мехом: внутрь её закроют пучки, наружу торчат волоски разной длины (контур неровный, воздушный)
  for (let i = 0; i < 9000; i++) {
    const [x, y] = edge(3, 20), [nx, ny] = nrm(x, y), a = Math.atan2(ny, nx) + (rnd() - 0.5) * 1.1 + 0.3 * Math.sin(x * 0.04 + y * 0.035);
    // На скруглении угла волоски короче — иначе они веером заполняют угол и он читается прямым
    const qx = Math.abs(x - cx) - (hw - R), qy = Math.abs(y - cy) - (hh - R), arc = qx > 0 && qy > 0 ? 0.5 : 1;
    const L = arc * (8 + rnd() * 18) * (0.75 + 0.4 * (0.5 + 0.5 * Math.sin(x * 0.03 - y * 0.027))), sh = shade(x, y) + (rnd() - 0.5) * 0.04;
    hair(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, (rnd() - 0.5) * 0.6, 0.6 + rnd() * 0.6, hsl(H0, S0, L0 - 0.03 + sh, 0.75), hsl(H0, S0 * 0.85, L0 + 0.05 + sh, 0.3));
  }
  // 3. Основной мех — пучки в три слоя на отдельном холсте, затем мягко размываются: пух, а не щетина
  const A = document.createElement("canvas"); A.width = W; A.height = H; ctx = A.getContext("2d"); ctx.lineCap = "round";
  const LAYERS = [[11, 13, -0.05, 0.7], [10, 11, -0.015, 0.75], [9, 9, 0.02, 0.8]];
  for (const [step, size, dl, alpha] of LAYERS) {
    const n = Math.round(((W - 2 * F) * (H - 2 * F)) / (step * step));
    for (let i = 0; i < n; i++) {
      const [x, y] = inside(1), [dx, dy] = dirAt(x, y, 0.7), sz = size * (0.75 + rnd() * 0.5), sh = shade(x, y) + (rnd() - 0.5) * 0.035;
      const tx = x + dx * sz * 1.3, ty = y + dy * sz * 1.3, k = 10 + Math.floor(rnd() * 6);
      for (let j = 0; j < k; j++) {
        const u = (rnd() - 0.5) * sz, v = -rnd() * sz * 0.4;
        const bx = x - dy * u + dx * v, by = y + dx * u + dy * v;
        const ex = tx + (rnd() - 0.5) * sz * 0.45, ey = ty + (rnd() - 0.5) * sz * 0.45;
        hair(bx, by, ex, ey, (rnd() - 0.5) * 0.35, 0.6 + rnd() * 0.5, hsl(H0, S0, L0 + dl - 0.04 + sh, alpha), hsl(H0, S0 * 0.92, L0 + dl + 0.035 + sh, alpha));
      }
    }
  }
  g.filter = "blur(0.9px)"; g.drawImage(A, 0, 0); g.filter = "none"; ctx = g;
  // 4. Тонкие светлые волоски поверх, редко и прозрачно — фактура видна, но остаётся мягкой; часть выходит за край
  for (let i = 0; i < 7000; i++) {
    const [x, y] = rnd() < 0.8 ? inside(6) : edge(0, 18), [dx, dy] = dirAt(x, y, 1.2), L = 7 + rnd() * 13, sh = shade(x, y);
    hair(x, y, x + dx * L, y + dy * L, (rnd() - 0.5) * 0.5, 0.45 + rnd() * 0.35, hsl(H0, S0 * 0.85, L0 + 0.03 + sh, 0.3), hsl(H0, S0 * 0.7, L0 + 0.1 + sh, 0.35));
  }
  return c.toDataURL("image/png");
}, [TONES[tone], Number(seed)]);
await b.close();
await sharp(Buffer.from(url.split(",")[1], "base64")).webp({ quality: 92, alphaQuality: 100 }).toFile(out);
console.log(out);
