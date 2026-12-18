// 12 цветовых вариантов логотипа pAv для показа (заказчик 2026-12-02): «A» без изменений, перекрашиваются «p» и «v» (мех и пятна)
// по схемам цветового круга — монохромная, аналоговая, комплементарная, триада, сплит-комплемент; 2–3 семейства цветов на знак.
// Цвета задаются в CIE LCh [L, C, h] относительно «A»: бирюза L59 C32 h210, фиолетовые пятна L49 C70 h311.
// Перекраска — design/logo-pav.mjs (P_LAB/V_LAB, Lab-смешение, фактура и светлота исходных букв сохраняются), PNG без потерь.
// Запуск: node design/logo-variants.mjs <папка вывода> [logos|sheet|all]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "/home/coder/novi/project/gluhonemye/node_modules/@playwright/test/index.mjs";
import sharp from "/home/coder/novi/project/gluhonemye/node_modules/.pnpm/sharp@0.34.5/node_modules/sharp/lib/index.js";

const ROOT = "/home/coder/novi/project/gluhonemye/";
sharp.cache(false); // libvips кэширует файлы по имени: иначе все варианты читали бы первый pAv-logo-hue.webp
const OUT = path.resolve(process.argv[2] ?? "screenshots/logo-variants") + "/";
const STEP = process.argv[3] ?? "all";

// Только оттенок (заказчик 2026-12-02: «возьми изначальный вариант, не меняй мех — ничего, кроме оттенка»): исходные буквы заказчика,
// светлота каждого пикселя сохраняется, меняются цвет меха и цвет пятен. «p» — как «v»: мех одного цвета, пятна другого, контрастного.
// Светлота задана исходником: мех «p» L41, пятна «p» L69, мех «v» L81, пятна «v» L64 — цвета ниже [L, C, h] с этой светлотой (для образцов).
// v: null — «v» исходная (жёлтая с голубыми пятнами).
const PF = 41, PS = 69, VF = 81, VS = 64;
export const VARIANTS = [
  { slug: "kak-v", name: "Как «v»", scheme: "Комплементарная", note: "Пара «v» наоборот: синяя «p» в медовых пятнах рядом с жёлтой «v» в голубых.", p: [[PF, 48, 268], [82, 56, 86]], v: null },
  { slug: "zerkalo-a", name: "Зеркало «A»", scheme: "Палитра «A»", note: "Краски «A» поменялись местами: фиолетовая «p» в бирюзе, бирюзовая «v» в фиолете.", p: [[PF, 52, 306], [PS, 32, 200]], v: [[VF, 28, 200], [VS, 55, 298]] },
  { slug: "indigo-i-limon", name: "Индиго и лимон", scheme: "Комплементарная", note: "Индиго между бирюзой и фиолетом «A», лимон — ему напротив.", p: [[PF, 50, 286], [82, 60, 92]], v: [[VF, 64, 92], [VS, 50, 286]] },
  { slug: "fiolet-i-zheltyj", name: "Фиолет и жёлтый", scheme: "Триада", note: "Бирюза, фиолет «A» и жёлтый — равноудалённые на круге.", p: [[PF, 55, 306], [82, 62, 90]], v: [[VF, 67, 88], [VS, 55, 296]] },
  { slug: "sliva-i-myata", name: "Слива и мята", scheme: "Комплементарная", note: "Слива — тёплая сторона фиолета «A», мята — светлая сторона бирюзы.", p: [[PF, 45, 330], [76, 30, 172]], v: [[VF, 30, 172], [VS, 48, 330]] },
  { slug: "sinij-i-rozovyj", name: "Синий и розовый", scheme: "Комплементарная, мягкая", note: "Синий рядом с бирюзой «A», розовый — рядом с её фиолетом.", p: [[PF, 46, 258], [76, 38, 352]], v: [[VF, 30, 352], [VS, 46, 258]] },
  { slug: "malina-i-zheltyj", name: "Малина и жёлтый", scheme: "Триада", note: "Малиновая «p» в жёлтых пятнах, жёлтая «v» — в малиновых.", p: [[PF, 55, 352], [82, 62, 90]], v: [[VF, 67, 88], [VS, 55, 352]] },
  { slug: "biryuza-i-siren", name: "Бирюза и сирень", scheme: "Палитра «A», монохром", note: "Глубокая бирюза в сиреневых пятнах — те же краски, что у «A».", p: [[PF, 34, 212], [PS, 40, 305]], v: [[VF, 28, 198], [VS, 55, 298]] },
  { slug: "izumrud-i-lavanda", name: "Изумруд и лаванда", scheme: "Аналоговая", note: "Изумруд — сосед бирюзы «A», лаванда — её фиолета.", p: [[PF, 36, 170], [PS, 36, 300]], v: [[VF, 30, 300], [VS, 36, 172]] },
  { slug: "okean", name: "Океан", scheme: "Аналоговая", note: "Синий и аква — холодная сторона бирюзы «A».", p: [[PF, 46, 255], [PS, 32, 195]], v: [[VF, 28, 195], [VS, 46, 255]] },
  { slug: "lavanda-i-myod", name: "Лаванда и мёд", scheme: "Комплементарная, мягкая", note: "Лаванда и мёд — пара «A» и «v» на полтона тише.", p: [[PF, 42, 296], [80, 55, 82]], v: [[VF, 55, 84], [VS, 42, 298]] },
  { slug: "fuksiya-i-biryuza", name: "Фуксия и бирюза", scheme: "Комплементарная", note: "Фуксия в пятнах бирюзы «A» — самый яркий вариант.", p: [[PF, 55, 336], [PS, 30, 200]], v: [[VF, 28, 200], [VS, 52, 336]] },
];
const V0 = [[VF, 67, 86], [VS, 34, 248]]; // исходная «v»
const A = { fur: [59, 32, 210], spot: [49, 70, 311] };

const lab = ([L, C, h]) => [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)];
const fLi = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
const gam = (c) => Math.round(255 * Math.min(1, Math.max(0, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)));
const hex = (lch) => {
  const [L, a, b] = lab(lch), y = (L + 16) / 116, X = fLi(a / 500 + y) * 0.95047, Y = fLi(y), Z = fLi(y - b / 200) * 1.08883;
  return "#" + [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map(gam).map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase();
};
const num = (i) => String(i + 1).padStart(2, "0");
fs.mkdirSync(OUT + "po-otdelnosti", { recursive: true });
const logoFile = (i) => `${OUT}po-otdelnosti/${num(i)}-${VARIANTS[i].slug}-prozrachnyj.png`;

// 1. Логотипы: исходные буквы, перекраска в Lab, PNG без потерь, обрезка по меху с полем 4 %.
if (STEP !== "sheet") {
  const tmp = fs.mkdtempSync("/tmp/pav-variants-");
  for (const [i, v] of VARIANTS.entries()) {
    const ch = (c) => c.slice(1); // [C, h]: светлоту даёт исходник; у светлых пятен «p» — своя светлота [C, h, L]
    const env = { ...process.env, P_HUE: JSON.stringify({ fur: v.p[0][0] !== PF ? [v.p[0][1], v.p[0][2], v.p[0][0]] : ch(v.p[0]), spot: v.p[1][0] !== PS ? [v.p[1][1], v.p[1][2], v.p[1][0]] : ch(v.p[1]) }), ...(v.v ? { V_HUE: JSON.stringify({ fur: ch(v.v[0]), spot: ch(v.v[1]) }) } : { V_TONE: "original" }) };
    execFileSync("node", [ROOT + "design/logo-pav.mjs", tmp + "/"], { env, stdio: "ignore" });
    const t = await sharp(`${tmp}/pAv-logo-hue.webp`).trim({ threshold: 10 }).png().toBuffer({ resolveWithObject: true });
    const pad = Math.round(t.info.height * 0.04);
    await sharp(t.data).extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png({ compressionLevel: 9 }).toFile(logoFile(i));
    console.log(num(i), v.name);
  }
  fs.rmSync(tmp, { recursive: true });
}

// 2. Презентация: общий лист 3 × 4 и карточка на каждый вариант. HTML → Chromium, 2x, PNG без потерь.
if (STEP !== "logos") {
  const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
  const sw = (c, label) => `<span class="sw"><i style="background:${hex(c)}"></i><b>${label}</b><em>${hex(c)}</em></span>`;
  const swatches = (v) => `<div class="swatches"><div class="grp"><span class="who">p</span>${sw(v.p[0], "мех")}${sw(v.p[1], "пятна")}</div>
    <div class="grp fixed"><span class="who">A</span>${sw(A.fur, "мех")}${sw(A.spot, "пятна")}</div>
    <div class="grp"><span class="who">v</span>${sw((v.v ?? V0)[0], "мех")}${sw((v.v ?? V0)[1], "пятна")}</div></div>`;
  const card = (v, i) => `<article><header><span class="n">${num(i)}</span><span class="scheme">${v.scheme}</span></header>
    <h3>${v.name}</h3><div class="logo"><img src="${img(logoFile(i))}"></div><p>${v.note}</p>${swatches(v)}</article>`;
  const CSS = `*{box-sizing:border-box} body{margin:0;background:#F3F1F6;font-family:Geologica,sans-serif;color:#1D1C1A;-webkit-font-smoothing:antialiased}
    article{background:#fff;border-radius:32px;padding:28px 30px 26px;display:grid;gap:6px;box-shadow:0 1px 2px rgb(29 28 26/.04),0 24px 48px -36px rgb(60 50 120/.28)}
    header{display:flex;align-items:center;gap:12px} .n{font-size:15px;font-weight:600;color:#9A94A6;letter-spacing:.04em}
    .scheme{padding:5px 12px;border-radius:99px;background:#F1EEF6;font-size:14px;font-weight:500;color:#4E3373}
    h3{margin:4px 0 0;font-size:28px;font-weight:600;letter-spacing:-.02em}
    .logo{display:grid;place-items:center;padding:22px 6px 16px;min-height:300px} .logo img{width:100%;height:auto;display:block}
    p{margin:0 0 14px;font-size:16px;line-height:1.45;color:#6B6760;min-height:2.9em}
    .swatches{display:flex;gap:18px;padding-top:16px;border-top:1px solid #EFECF3}
    .grp{display:flex;align-items:flex-start;gap:8px} .grp.fixed{opacity:.55}
    .who{font-size:15px;font-weight:600;width:14px;padding-top:6px;color:#6B6760}
    .sw{display:grid;justify-items:center;gap:3px;width:52px} .sw i{width:34px;height:34px;border-radius:50%;box-shadow:inset 0 0 0 1px rgb(29 28 26/.08)}
    .sw b{font-size:12px;font-weight:500;color:#6B6760} .sw em{font-style:normal;font-size:10.5px;color:#9A94A6;letter-spacing:.02em}`;
  const page = (body, w) => `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Geologica:wght@400;500;600&display=block" rel="stylesheet">
    <style>${CSS} main{width:${w}px}</style><main>${body}</main>`;
  const br = await chromium.launch({ args: ["--disable-gpu"] });
  const shot = async (html, w, out) => {
    const p = await br.newPage({ viewport: { width: w, height: 1000 }, deviceScaleFactor: 2 });
    await p.setContent(html, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready);
    await p.locator("main").screenshot({ path: out }); await p.close();
  };
  const SCHEMES = ["Палитра «A»", "Комплементарная", "Аналоговая", "Триада"];
  await shot(page(`<div style="padding:88px 96px 96px">
    <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:40px;margin-bottom:48px">
      <div><h1 style="margin:0;font-size:56px;font-weight:600;letter-spacing:-.03em">pAv — цвета логотипа</h1>
      <p style="margin:12px 0 0;font-size:22px;color:#6B6760;min-height:0">Исходные буквы, мех без изменений · меняется только оттенок «p» и «v» · «A» как есть</p></div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;max-width:640px">${SCHEMES.map((s) => `<span class="scheme" style="font-size:15px">${s}</span>`).join("")}</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:32px">${VARIANTS.map(card).join("")}</div></div>`, 2160), 2160, `${OUT}pAv-12-variantov.png`);
  for (const [i, v] of VARIANTS.entries()) {
    await shot(page(`<div style="padding:56px"><article style="padding:40px 48px 36px">
      <header><span class="n">${num(i)} / 12</span><span class="scheme">${v.scheme}</span></header>
      <h3 style="font-size:40px">${v.name}</h3><div class="logo" style="padding:40px 120px 32px"><img src="${img(logoFile(i))}"></div>
      <p style="font-size:19px">${v.note}</p>${swatches(v)}</article></div>`, 1400), 1400, `${OUT}po-otdelnosti/${num(i)}-${v.slug}.png`);
  }
  await br.close();
  console.log("лист и карточки готовы:", OUT);
}
