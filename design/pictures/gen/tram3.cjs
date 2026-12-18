const fs = require("fs");
const { camera, rpoly, f1 } = require("./persp.cjs");
const CAM = JSON.parse(process.env.CAM || "null") || { C: [7, 1.8, 6.8], T: [-6, 1.6, 0] };
const cam = camera(CAM.C, CAM.T);
const P = (x, y, z) => cam([x, y, z]);
const L = 14, A = 0.9, B = 1.25, YB = 0.35, YT = 3.06;
// точка контура в плане: u<=0 — ближний борт (x = u - A), 0..π — лобовая дуга
// лоб в плане — суперэллипс (плоская середина, скруглённые углы)
const NE = 3, pw = (v, e) => Math.sign(v) * Math.abs(v) ** e;
const plan = (u) => { if (u <= 0) return [u - A, B, [0, 1]]; const sn = Math.sin(u), cs = Math.cos(u), x = -A + A * pw(sn, 2 / NE), z = B * pw(cs, 2 / NE); return [x, z, [pw((x + A) / A, NE - 1) / A, pw(z / B, NE - 1) / B]]; };
const vis = (u) => { const [x, z, n] = plan(u); return n[0] * (CAM.C[0] - x) + n[1] * (CAM.C[2] - z) > 0; };
// граница видимости на лбу
let uMax = 0; for (let u = 0; u <= Math.PI; u += 0.005) if (vis(u)) uMax = u;
const us = (u0, u1) => { const out = [], a = Math.max(u0, -(L - A)), b = Math.min(u1, uMax); if (b <= a) return out; const n = Math.max(2, Math.ceil((Math.min(b, 0) - Math.min(a, 0)) / 2) + Math.ceil((Math.max(b, 0) - Math.max(a, 0)) / 0.06)); for (let i = 0; i <= n; i++) out.push(a + (b - a) * i / n); return out; };
// купол лба: верх кузова на лобовой дуге опускается к середине
const dome = (u, y) => (u > 0 && y > 2 ? y - 0.24 * Math.sin(u) * (y - 2) / (YT - 2) : y);
const band = (u0, u1, y0, y1) => { const u = us(u0, u1); if (!u.length) return []; const top = u.map((v) => { const [x, z] = plan(v); return P(x, dome(v, y1), z); }); const bot = u.map((v) => { const [x, z] = plan(v); return P(x, dome(v, y0), z); }).reverse(); return [...top, ...bot]; };
const sx = (x) => x + A; // x на борту → u

const fitPts = [];
for (const u of us(-(L - A), uMax)) { const [x, z] = plan(u); fitPts.push([x, YT, z], [x, -0.3, z]); }
const SL = -15.4 + 0.6 * 26;
fitPts.push([-6.6, 4.36, 0.85], [-6.6, 4.36, -0.85], [0.9, 0, 0.76], [0.9, 0, -0.76], [0.9, -0.16, 0.76], [SL + 0.26, -0.16, -1.3], [SL + 0.26, -0.32, 1.3], [SL, -0.32, 1.3], [-15.4, -0.32, 1.3], [-15.6, 0, -0.76]);
const fit = cam.fit(fitPts, 40, 472, 462, 400);

// рельсы и шпалы
let sleepers = "";
for (let i = 0, x = -15.4; x <= SL + 0.01; x = -15.4 + 0.6 * ++i) sleepers += `<path d="${rpoly([P(x, -0.16, -1.3), P(x + 0.26, -0.16, -1.3), P(x + 0.26, -0.16, 1.3), P(x + 0.26, -0.32, 1.3), P(x, -0.32, 1.3), P(x, -0.16, 1.3)], 0.6)}"/>`;
const rail = (z) => rpoly([P(0.9, 0, z - 0.04), P(-15.6, 0, z - 0.04), P(-15.6, 0, z + 0.04), P(-15.6, -0.16, z + 0.04), P(0.9, -0.16, z + 0.04), P(0.9, 0, z + 0.04)], 0.5);
const railTop = (z) => rpoly([P(0.9, 0, z - 0.04), P(-15.6, 0, z - 0.04), P(-15.6, 0, z + 0.04), P(0.9, 0, z + 0.04)], 0);
// колёса
const circ = (x, y, z, r, n = 24) => { const p = []; for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; p.push(P(x + r * Math.cos(a), y + r * Math.sin(a), z)); } return rpoly(p, 0); };
const wheels = [-2.85, -4.75, -9.25, -11.15].map((x) => `<path fill="#3E3C44" d="${circ(x, 0.35, 0.74, 0.35)}"/><path fill="#9CA3AD" d="${circ(x, 0.35, 0.76, 0.13, 16)}"/>`).join("");
// токоприёмник-ромб (в плоскости x–y по оси вагона), полоз поперёк
const pc = -6.6, pg = (dx, y, z = 0) => P(pc + dx, y, z);
const panto = `M${pg(-0.3, 3.12)}L${pg(-1.0, 3.75)}L${pg(-0.25, 4.36)}M${pg(0.3, 3.12)}L${pg(1.0, 3.75)}L${pg(0.25, 4.36)}M${pg(-1.0, 3.75)}L${pg(1.0, 3.75)}`.replace(/,/g, " ");
const pan = rpoly([pg(-0.12, 4.36, 0.85), pg(0.12, 4.36, 0.85), pg(0.12, 4.36, -0.85), pg(-0.12, 4.36, -0.85)], 1);
const panS = rpoly([pg(-0.12, 4.36, 0.85), pg(-0.12, 4.36, -0.85), pg(-0.12, 4.26, -0.85), pg(-0.12, 4.26, 0.85)], 1.5);

// кузов и полосы
const bodyP = band(-(L - A), 9, YB, YT);
const pinkP = band(-(L - A), 9, YB, 1.3);
const roofP = band(-(L - A), 9, 2.9, YT + 0.05);
// окна борта
const sideWins = [[-2.75, -3.9], [-3.97, -5.12], [-5.19, -6.35], [-7.95, -9.04], [-9.1, -10.2], [-10.27, -11.4], [-12.95, -13.75]];
const winP = sideWins.map(([a, b]) => rpoly(band(sx(b), sx(a), 1.5, 2.62), 2.5));
const doors = [[-1.35, -2.55], [-6.6, -7.8], [-11.6, -12.8]];
const doorP = doors.map(([a, b]) => rpoly(band(sx(b), sx(a), YB + 0.05, 2.68), 2));
const doorG = doors.flatMap(([a, b]) => { const m = (a + b) / 2; return [rpoly(band(sx(m + 0.04), sx(a - 0.08), 1.25, 2.55), 2), rpoly(band(sx(b + 0.08), sx(m - 0.04), 1.25, 2.55), 2)]; });
// лобовое стекло и боковое окно кабины
const wsP = rpoly(band(0.32, 2.85, 1.25, 2.7), 4);
const cabW = rpoly(band(sx(-1.12), 0.2, 1.5, 2.62), 2.5);
// фары
const lamp = (u) => { const [x, z, n] = plan(u), l = Math.hypot(...n), nx = n[0] / l, nz = n[1] / l, p = []; for (let k = 0; k < 18; k++) { const a = k / 18 * 2 * Math.PI; p.push(P(x + 0.01 * nx - 0.13 * Math.cos(a) * nz, 0.9 + 0.13 * Math.sin(a), z + 0.01 * nz + 0.13 * Math.cos(a) * nx)); } return rpoly(p, 0); };

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF9EF"/><stop offset="1" stop-color="#F1E2C8"/></linearGradient>
    <linearGradient id="pink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0AFC3"/><stop offset="1" stop-color="#D8849E"/></linearGradient>
    <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F1EE"/><stop offset="1" stop-color="#D3CFC8"/></linearGradient>
    <linearGradient id="door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBDCC3"/><stop offset="1" stop-color="#D6C2A2"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4F1FB"/><stop offset="1" stop-color="#A9CAE7"/></linearGradient>
    <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A5862"/><stop offset="1" stop-color="#36343C"/></linearGradient>
    <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D5DAE0"/><stop offset="1" stop-color="#8E96A0"/></linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>
    <clipPath id="bodyClip"><path d="${rpoly(bodyP, 4)}"/></clipPath>
  </defs>

  <!-- шпалы и рельсы -->
  <g fill="#BDB8AF">${sleepers}</g>
  <path fill="url(#steel)" d="${rail(-0.72)}"/><path fill="#E4E8EC" d="${railTop(-0.72)}"/>
  <path fill="url(#steel)" d="${rail(0.72)}"/><path fill="#E4E8EC" d="${railTop(0.72)}"/>
  <!-- колёса -->
  ${wheels}

  <!-- токоприёмник -->
  <path fill="none" stroke="#55535C" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="${panto}"/>
  <path fill="#55535C" d="${panS}"/><path fill="#7A7882" d="${pan}"/>

  <!-- кузов -->
  <path fill="url(#cream)" d="${rpoly(bodyP, 4)}"/>
  <g clip-path="url(#bodyClip)">
    <path fill="url(#pink)" d="${rpoly(pinkP, 0)}"/>
    <path fill="url(#roof)" d="${rpoly(roofP, 0)}"/>
  </g>
  <g clip-path="url(#bodyClip)">
    <path fill="#3E3C44" d="${rpoly(band(-0.2, 9, YB - 0.05, 0.5), 0)}"/>
    <path fill="#A8607A" opacity=".45" filter="url(#soft)" d="${rpoly(band(-(L - A), 9, 0, 0.75), 0)}"/>
    <path fill="#8F6E84" opacity=".2" filter="url(#soft)" d="${rpoly(band(0.35, 9, -1, 5), 0)}"/>
    <path fill="#8F6E84" opacity=".25" filter="url(#soft)" d="${rpoly(band(1.95, 9, -1, 5), 0)}"/>
    <path fill="#fff" opacity=".5" filter="url(#soft2)" d="${rpoly(band(-(L - A), 9, 2.72, 2.84), 0)}"/>
    <path fill="#fff" opacity=".35" filter="url(#soft2)" d="${rpoly(band(-0.1, 0.25, 0.6, 2.8), 0)}"/>
  </g>
  <g fill="url(#door)">${doorP.map((d) => `<path d="${d}"/>`).join("")}</g>

  <!-- стёкла -->
  <g fill="url(#glass)">${[...winP, ...doorG, cabW, wsP].map((d) => `<path d="${d}"/>`).join("")}</g>
  <path fill="#F4E7D2" d="${rpoly(band(Math.PI / 2 - 0.035, Math.PI / 2 + 0.035, 1.25, 2.7), 0)}"/>
  <g fill="#fff" opacity=".45" filter="url(#soft2)">${[...sideWins.map(([a, b]) => band(sx(b), sx(b) + 0.35, 1.5, 2.62)), band(0.45, 0.85, 1.25, 2.6), band(1.75, 2.0, 1.25, 2.6)].filter((p) => p.length).map((p) => `<path d="${rpoly(p, 0)}"/>`).join("")}</g>
  <path fill="#FFF4D2" d="${lamp(1.1)}"/><path fill="#FFF4D2" d="${lamp(Math.PI - 1.1)}"/>
</svg>
`;
fs.writeFileSync(process.argv[2], svg);
console.error("top", fit.top, "uMax", uMax.toFixed(2));
