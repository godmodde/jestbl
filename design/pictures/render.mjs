// Векторные картинки слов (заказчик 2026-12-10: «реалистичнее, без искажений», «векторные под стиль сайта»).
// Исходники — design/pictures/src/*.svg (512×512, прозрачный фон). Растр — PNG 512 px под прежними именами,
// поэтому контент (content/kids.mts) и база не меняются.
// Запуск: node design/pictures/render.mjs [имя ...]   (без имён — все)
// Куда: src/friend*.svg и src/items/*.svg → public/kids/, остальное → public/pictures/.
import { createRequire } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require("../../node_modules/.pnpm/sharp@0.34.5/node_modules/sharp");
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");
const src = join(here, "src");

const jobs = [
  ...readdirSync(src).filter((f) => f.endsWith(".svg")).map((f) => [join(src, f), f.startsWith("friend") ? join(root, "public/kids", f) : join(root, "public/pictures", f)]),
  ...readdirSync(join(src, "items")).filter((f) => f.endsWith(".svg")).map((f) => [join(src, "items", f), join(root, "public/kids/items", f)]),
].map(([from, to]) => [from, to.replace(/\.svg$/, ".png")]);

// палитра 256 цветов с дизерингом: набор 1,1 МБ вместо ≈4; полос на градиентах при показе до 140 px не видно
const PNG = { palette: true, colors: 256, quality: 100, effort: 10, dither: 1 };
const only = process.argv.slice(2);
for (const [from, to] of jobs) {
  const name = from.split("/").pop().replace(".svg", "");
  if (only.length && !only.includes(name)) continue;
  await sharp(readFileSync(from), { density: 144 }).resize(512, 512).png(PNG).toFile(to);
  console.log(name, "→", to.replace(root + "/", ""));
}
