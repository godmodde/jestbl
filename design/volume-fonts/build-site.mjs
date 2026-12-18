// Лист «Шрифт для всего сайта»: 01 — как сейчас (пушистые заголовки Fluffy Pink Caps), 02–04 — один обычный шрифт на всё, без объёма; фрагмент страницы «Учиться»
import fs from "node:fs";
import { puffyFilters, TONES } from "./puffy.mjs";
const SOFT = { spec: 0.35, exp: 9, gloss: 0.32, blur: 0.055, scale: 5 }; // матовый мягкий объём, без глянцевого блика
// фильтры шрифта Pink Caps — как PlushInk на сайте
const STOPS = [0.22, 0.44, 0.64, 0.84, 1.04, 1.5];
const table = (hex, i) => { const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255; return STOPS.map((k) => (k <= 1 ? c * k : c + (k - 1) * (1 - c)).toFixed(3)).join(" "); };
const plushInk = TONES.map((h, t) => `<filter id="f${t}" x="-4%" y="-4%" width="108%" height="112%" color-interpolation-filters="sRGB">
<feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0"/>
<feComponentTransfer result="tone"><feFuncR type="table" tableValues="${table(h, 0)}"/><feFuncG type="table" tableValues="${table(h, 1)}"/><feFuncB type="table" tableValues="${table(h, 2)}"/></feComponentTransfer>
<feDropShadow in="tone" dx="0" dy="1" stdDeviation="0.8" flood-color="#2B1838" flood-opacity="0.1"/></filter>`).join("");
const word = (w, id, tone, start) => { let n = start; return `<span class="w">${Array.from(w).map((ch) => `<span style="filter:url(#${id(tone ?? n++ % 4)})">${ch}</span>`).join("")}</span>`; };
const OPTS = [
  { n: "01", name: "Fluffy Pink Caps", chip: "Сейчас на сайте", note: "Мех нарисован внутри букв. Только русские буквы, цифры — отдельными картинками.", fam: "'Fluffy Pink Caps'", cls: "fluffy", fluffy: true },
  { n: "02", name: "Nunito", chip: "Один шрифт на весь сайт", note: "Круглые концы букв, мягкий, хорошо читается и в мелком тексте.", fam: "Nunito", plain: { h: [800, 96, "-0.025em"], b: 600 } },
  { n: "03", name: "Rubik", chip: "Один шрифт на весь сайт", note: "Слегка скруглённые углы, плотный и спокойный.", fam: "Rubik", plain: { h: [700, 96, "-0.03em"], b: 500 } },
  { n: "04", name: "Unbounded", chip: "Один шрифт на весь сайт", note: "Широкий и современный: заметные заголовки, текст шире обычного.", fam: "Unbounded", plain: { h: [700, 74, "-0.035em"], b: 500 } },
];
const plainPanel = (o) => `<section class="opt">
  <header><span class="n">${o.n}</span><h2>${o.name}</h2><span class="chip">${o.chip}</span></header>
  <p class="note">${o.note}</p>
  <div class="site plain" style="--fam:'${o.fam}';--hw:${o.plain.h[0]};--hs:${o.plain.h[1]}px;--hl:${o.plain.h[2]};--bw:${o.plain.b}">
    <i class="blob a"></i><i class="blob b"></i><i class="blob c"></i>
    <h3 class="h1">Давай<br>попробуем</h3>
    <p class="sub">Три жеста прямо здесь: сначала смотрим, что они значат, потом пробуем узнать. Без регистрации.</p>
    <div class="row">
      <article class="plate pink">
        <div class="head">Для детей</div><span class="pill">3–12 лет</span>
        <p>Три жеста из темы «Семья»: смотрим и играем. В конце — наклейки.</p>
        <span class="btn">Попробовать →</span>
      </article>
      <article class="plate blue card">
        <div class="age">6–12 лет</div>
        <div><div class="num">60</div><div class="unit">жестов</div></div>
        <div><div class="price">3 000 ₽ в месяц<br>5 000 ₽ за 2 месяца</div><span class="btn">Открыть →</span></div>
      </article>
    </div>
  </div></section>`;
const panel = (o, i) => {
  if (o.plain) return plainPanel(o);
  const id = (s) => (t) => (o.fluffy ? `f${t}` : `${s}${t}`);
  const title = `${word("ДАВАЙ", id("h"), null, 0)}<br>${word("ПОПРОБУЕМ", id("h"), null, 5)}`;
  const kids = word("ДЛЯ", id("m"), 4, 0) + " " + word("ДЕТЕЙ", id("m"), 4, 0);
  const num = o.fluffy
    ? `<span class="w"><img src="40-5.webp" alt="" style="height:.78em"><img src="34-5.webp" alt="" style="height:.78em;margin-left:-.02em"></span>`
    : word("60", id("n"), 5, 0);
  return `<section class="opt">
  <header><span class="n">${o.n}</span><h2>${o.name}</h2><span class="chip ${o.fluffy ? "now" : ""}">${o.chip}</span></header>
  <p class="note">${o.note}</p>
  <div class="site" style="--fam:${o.fam};--w:${o.w ?? 400};--ls:${o.ls ?? "-0.07em"};--h:${(o.sz ?? [112, 60, 176])[0]}px;--hd:${(o.sz ?? [112, 60, 176])[1]}px;--nm:${(o.sz ?? [112, 60, 176])[2]}px">
    <i class="blob a"></i><i class="blob b"></i><i class="blob c"></i>
    <h3 class="h1 ${o.cls ?? ""}">${title}</h3>
    <p class="sub">Три жеста прямо здесь: сначала смотрим, что они значат, потом пробуем узнать. Без регистрации.</p>
    <div class="row">
      <article class="plate pink">
        <div class="head ${o.cls ?? ""}">${kids}</div><span class="pill">3–12 лет</span>
        <p>Три жеста из темы «Семья»: смотрим и играем. В конце — наклейки.</p>
        <span class="btn">Попробовать →</span>
      </article>
      <article class="plate blue card">
        <div class="age">6–12 лет</div>
        <div><div class="num ${o.cls ?? ""}">${num}</div><div class="unit">жестов</div></div>
        <div><div class="price">3 000 ₽ в месяц<br>5 000 ₽ за 2 месяца</div><span class="btn">Открыть →</span></div>
      </article>
    </div>
  </div></section>`;
};
fs.writeFileSync(new URL("index.html", import.meta.url), `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Шрифт сайта pAv</title>
<link href="https://fonts.googleapis.com/css2?family=Geologica:wght@400;600&family=Onest:wght@400;500;600&family=M+PLUS+Rounded+1c:wght@800&family=Nunito:wght@400;500;600;700;800&family=Rubik:wght@400;500;600;700&family=Unbounded:wght@400;500;600;700&display=block" rel="stylesheet">
<style>
@font-face{font-family:"Fluffy Pink Caps";src:url("fonts/FluffyPinkCaps-Regular.woff2") format("woff2");font-display:block}
:root{--bg:#F3F0F7;--ink:#1D1C1A;--muted:#6B6760;--paper:#FAF7F3;--pink:#E8B9C8;--pink-ink:#7A2E4F;--blue:#AFCBE6;--blue-ink:#1F4E7A}
*{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--ink);font-family:Onest,sans-serif;-webkit-font-smoothing:antialiased}
main{width:2200px;padding:88px 100px 100px}
h1{margin:0;font:600 60px/1.05 Geologica,sans-serif;letter-spacing:-.03em} .lead{margin:14px 0 56px;font:400 24px/1.45 Geologica,sans-serif;color:var(--muted);max-width:70ch}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:56px 48px}
header{display:flex;align-items:center;gap:14px} .n{font:600 20px Geologica;color:#9A94A6;letter-spacing:.04em}
h2{margin:0;font:600 34px Geologica;letter-spacing:-.02em} .chip{padding:7px 15px;border-radius:99px;background:#fff;color:#4E3373;font:600 16px Geologica}
.chip.now{background:#4F56C8;color:#fff} .note{margin:8px 0 18px;font:400 19px/1.4 Geologica;color:var(--muted)}
.site{position:relative;overflow:hidden;isolation:isolate;background:var(--paper);border-radius:36px;padding:52px 52px 56px;box-shadow:0 1px 2px rgb(29 28 26/.05),0 30px 60px -40px rgb(60 50 120/.35)}
.blob{position:absolute;z-index:-1;border-radius:50%;filter:blur(60px);opacity:.55} .blob.a{width:420px;height:320px;background:#F5C9D8;left:-80px;top:-60px}
.blob.b{width:380px;height:340px;background:#C9DDF2;right:-60px;top:140px} .blob.c{width:360px;height:260px;background:#DCCFEC;left:38%;bottom:-120px}
.w{display:inline-flex;white-space:nowrap}
.h1{margin:0;font-family:var(--fam);font-weight:var(--w);letter-spacing:var(--ls);font-size:var(--h);line-height:1.02;font-synthesis:none}
.h1.fluffy{line-height:.98}
.sub{margin:18px 0 36px;font-size:20px;line-height:1.45;color:#4A4640;max-width:44ch}
.row{display:grid;grid-template-columns:1.25fr 1fr;gap:28px;align-items:start}
.plate{position:relative;border-radius:28px;padding:30px;background:linear-gradient(180deg,color-mix(in oklch,var(--t) 62%,white),var(--t));
  box-shadow:inset 0 1px 0 rgb(255 255 255/.9),0 30px 60px -44px rgba(29,28,26,.5);color:var(--k)}
.pink{--t:var(--pink);--k:var(--pink-ink)} .blue{--t:var(--blue);--k:var(--blue-ink)}
.plate .head{font-family:var(--fam);font-weight:var(--w);letter-spacing:var(--ls);font-size:var(--hd);line-height:1.05;font-synthesis:none;white-space:nowrap}
.pill{display:inline-block;margin-top:12px;padding:6px 14px;border-radius:99px;background:rgb(255 255 255/.6);font:800 16px "M PLUS Rounded 1c"}
.plate p{margin:14px 0 26px;font:500 17px/1.4 Onest;opacity:.85;max-width:26ch}
.btn{display:inline-flex;align-items:center;min-height:48px;padding:0 22px;border-radius:99px;background:var(--k);color:#fff;font:600 17px Onest}
.card{display:grid;align-content:space-between;gap:18px;aspect-ratio:391/444}
.age{font:800 34px/1 "M PLUS Rounded 1c";letter-spacing:-.02em} .num{min-height:150px;display:flex;align-items:flex-end;font-family:var(--fam);font-weight:var(--w);font-size:var(--nm);line-height:.9;letter-spacing:var(--ls)}
.num.fluffy{line-height:.8}
/* обычный шрифт на всё: заголовки тушью и глубоким тоном плашки, без объёма */
.plain,.plain *{font-family:var(--fam),sans-serif!important} .plain .h1{font-weight:var(--hw);font-size:var(--hs);letter-spacing:var(--hl);line-height:1;color:var(--ink)}
.plain .sub{font-weight:400} .plain .plate .head{font-weight:var(--hw);font-size:52px;letter-spacing:var(--hl);line-height:1.05;color:var(--k)}
.plain .pill{font-weight:var(--bw)} .plain .plate p{font-weight:400} .plain .btn{font-weight:var(--bw)}
.plain .age{font-weight:var(--hw);letter-spacing:-.02em} .plain .num{font-weight:var(--hw);font-size:150px;letter-spacing:-.03em;color:#2F68A3}
.plain .unit{font-weight:var(--bw)} .plain .price{font-weight:400} .unit{margin-top:6px;font:600 21px Onest} .price{margin-bottom:16px;font:500 16px/1.35 Onest}
</style>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">${plushInk}${puffyFilters("h", 104, SOFT)}${puffyFilters("m", 54, SOFT)}${puffyFilters("n", 150, SOFT)}</svg>
<main><h1>Шрифт для всего сайта — 4 варианта</h1>
<p class="lead">01 — как сейчас: пушистые заголовки, остальной текст — Geologica и Onest. 02–04 — один обычный шрифт на весь сайт: заголовки, текст, цифры и кнопки, без объёма. Пример — начало страницы «Учиться».</p>
<div class="grid">${OPTS.map(panel).join("")}</div></main></html>`);
