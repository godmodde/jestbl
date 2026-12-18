// Выравнивает по вертикали картинки, которые ниже квадрата (машины, медведь, рыба): центр рисунка → y 256.
// Люди (погрудные, срез по низу) и мишка с вещами не трогаются. Запуск: node design/pictures/center.cjs
const sharp = require("../../node_modules/.pnpm/sharp@0.34.5/node_modules/sharp");
const fs = require("fs"), path = require("path");
const KEEP = new Set(["mama", "papa", "babushka", "dedushka", "malchik", "devochka", "friend"]);
(async () => {
  const dir = path.join(__dirname, "src");
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".svg"))) {
    const name = f.slice(0, -4); if (KEEP.has(name)) continue;
    const file = path.join(dir, f); let svg = fs.readFileSync(file, "utf8");
    // границы рисунка — по строкам с непрозрачными пикселями
    const px = await sharp(Buffer.from(svg)).resize(512, 512).ensureAlpha().raw().toBuffer();
    const rows = [...Array(512).keys()].filter((y) => { for (let x = 0; x < 512; x++) if (px[(y * 512 + x) * 4 + 3] > 8) return true; return false; });
    const top = rows[0], bottom = rows.at(-1) + 1, dy = Math.round(256 - (top + bottom) / 2);
    if (Math.abs(dy) < 12 || svg.includes('data-centered')) { console.log(name, "ok", top, bottom); continue; }
    const start = svg.includes("</defs>") ? svg.indexOf("</defs>") + 7 : svg.indexOf(">", svg.indexOf("<svg")) + 1;
    const end = svg.lastIndexOf("</svg>");
    svg = svg.slice(0, start) + `\n<g data-centered="1" transform="translate(0 ${dy})">` + svg.slice(start, end) + "</g>\n" + svg.slice(end);
    fs.writeFileSync(file, svg); console.log(name, "dy", dy, top, bottom);
  }
})();
