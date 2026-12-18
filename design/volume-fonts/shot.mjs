import { chromium } from "/home/coder/novi/project/gluhonemye/node_modules/@playwright/test/index.mjs";
const [,, html, out, w = "1580"] = process.argv;
const br = await chromium.launch({ args: ["--disable-gpu"] });
const p = await br.newPage({ viewport: { width: Number(w), height: 900 }, deviceScaleFactor: 2 });
await p.goto("file://" + html, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready);
await p.locator("main").screenshot({ path: out }); await br.close();
