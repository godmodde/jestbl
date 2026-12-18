const fs = require("fs");
const { camera, rpoly, f1 } = require("./persp.cjs");
const CAM = JSON.parse(process.env.CAM || "null") || { C: [5, 1.9, 6.5], T: [-14, 1.8, 0] };
const cam = camera(CAM.C, CAM.T);

// профиль носа (x,y) и сглаживание Катмулла–Рома
const NOSE = [[-5.6, 1.05], [-1.3, 0.48], [-0.4, 0.5], [-0.06, 0.85], [0, 1.4], [-0.1, 1.85], [-0.45, 2.3], [-1.35, 3.0], [-2.3, 3.72], [-3.1, 4.08], [-4.0, 4.2]];
function cr(pts, n = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const prof = cr(NOSE);
const zw = (x) => { const t = Math.min(Math.max((x + 3.5) / 3.5, 0), 1); return 1.6 - 0.42 * t * t; };
// x на профиле для высоты y (верхняя, лобовая часть)
const xAt = (y) => { const seg = prof.filter((p) => p[1] >= 1.3); for (let i = 0; i < seg.length - 1; i++) { const a = seg[i], b = seg[i + 1]; if ((y - a[1]) * (y - b[1]) <= 0) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return seg[seg.length - 1][0]; };
const P = (x, y, z) => cam([x, y, z]);
const quad = (x0, x1, y0, y1, z) => [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)];

// подгонка кадра
const SL = -52.8 + 0.6 * Math.floor(53.2 / 0.6); // последняя шпала
const fitPts = [[0.6, 0, 0.8], [0.6, 0, -0.8], [0.6, -0.17, 0.8], [SL + 0.26, -0.16, -1.35], [SL + 0.26, -0.34, 1.35], [SL, -0.34, 1.35], [-52.8, -0.34, 1.35], [-53, 0, -0.8], [-50.6, 4.2, 1.6], [-4, 4.2, 1.6], [0, 1.4, 1.18], [0, 1.4, -1.18], [-3.1, 4.08, -1.6], [-1.35, 3.0, -1.5]];
const fit = cam.fit(fitPts, 40, 472, 462, 380);

// ---------- рельсы и шпалы
let sleepers = "";
for (let i = 0, x = -52.8; x <= SL + 0.01; x = -52.8 + 0.6 * ++i) {
  const top = [P(x, -0.16, -1.35), P(x + 0.26, -0.16, -1.35), P(x + 0.26, -0.16, 1.35), P(x + 0.26, -0.34, 1.35), P(x, -0.34, 1.35), P(x, -0.16, 1.35)];
  sleepers += `<path d="${rpoly(top, 0.6)}"/>`;
}
const rail = (z) => rpoly([P(0.6, 0, z - 0.04), P(-53, 0, z - 0.04), P(-53, 0, z + 0.04), P(-53, -0.17, z + 0.04), P(0.6, -0.17, z + 0.04), P(0.6, 0, z + 0.04)], 0.5);
const railTop = (z) => rpoly([P(0.6, 0, z - 0.04), P(-53, 0, z - 0.04), P(-53, 0, z + 0.04), P(0.6, 0, z + 0.04)], 0);

// ---------- колёса и тележки
const wheel = (x, z) => { const pts = []; for (let k = 0; k < 28; k++) { const a = k / 28 * 2 * Math.PI; pts.push(P(x + 0.44 * Math.cos(a), 0.44 + 0.44 * Math.sin(a), z)); } return rpoly(pts, 0); };
const hub = (x, z) => { const pts = []; for (let k = 0; k < 20; k++) { const a = k / 20 * 2 * Math.PI; pts.push(P(x + 0.17 * Math.cos(a), 0.44 + 0.17 * Math.sin(a), z + 0.02)); } return rpoly(pts, 0); };
const bogie = (c) => `<path fill="url(#dark)" d="${rpoly(quad(c - 1.7, c + 1.7, 0.32, 0.86, 1.08), 2)}"/>` +
  [c - 1.25, c + 1.25].map((x) => `<path fill="#3E3C44" d="${wheel(x, 1.1)}"/><path fill="#9CA3AD" d="${hub(x, 1.1)}"/>`).join("");

// ---------- кузов головного вагона: бок и лоб
const sideNose = prof.map(([x, y]) => P(x, y, zw(x)));
const sidePoly = [P(-25, 1.05, 1.6), ...sideNose, P(-25, 4.2, 1.6)];
const front = prof.slice(prof.findIndex((p) => p[0] >= -1.3));
const nearC = front.map(([x, y]) => P(x, y, zw(x))), farC = front.map(([x, y]) => P(x, y, -zw(x))).reverse();
const frontPoly = [...nearC, ...farC];
// синяя полоса низа: бок и лоб
const BL = 1.78;
const sideBlue = [P(-25, 1.05, 1.6), ...sideNose.filter((_, i) => prof[i][1] <= BL), P(xAt(BL), BL, zw(xAt(BL))), P(-25, BL, 1.6)];
const fb = front.filter((p) => p[1] <= BL);
const frontBlue = [...fb.map(([x, y]) => P(x, y, zw(x))), P(xAt(BL), BL, zw(xAt(BL))), P(xAt(BL), BL, -zw(xAt(BL))), ...fb.map(([x, y]) => P(x, y, -zw(x))).reverse()];
// лобовое стекло
const ws = [];
for (let y = 2.38; y <= 3.56; y += 0.06) { const x = xAt(y); ws.push(P(x, y, zw(x) - 0.2)); }
const wsFar = ws.map((_, i) => { const y = 2.38 + i * 0.06, x = xAt(y); return P(x, y, -(zw(x) - 0.2)); }).reverse();
const windshield = [...ws, ...wsFar];
// фары
const lamp = (z) => { const y = 1.5, x = xAt(y) + 0.02, pts = []; for (let k = 0; k < 18; k++) { const a = k / 18 * 2 * Math.PI; pts.push(P(x, y + 0.11 * Math.sin(a), z + 0.2 * Math.cos(a))); } return rpoly(pts, 0); };

// ---------- окна и двери
const win = (x0, x1, z = 1.61, y0 = 2.3, y1 = 3.42) => `<path d="${rpoly(quad(x0, x1, y0, y1, z), 3)}"/>`;
function carWindows(o, first) {
  let s = "", doors = "";
  const D = first ? [[-5.0, -6.4], [-21.6, -23.0]] : [[-1.3, -2.7], [-22.2, -23.6]];
  D.forEach(([a, b]) => { doors += `<path d="${rpoly(quad(o + a, o + b, 1.12, 3.55, 1.605), 2)}"/>`; s += win(o + a - 0.15, o + (a + b) / 2 + 0.03, 1.61, 2.2, 3.4) + win(o + (a + b) / 2 - 0.03, o + b + 0.15, 1.61, 2.2, 3.4); });
  const x0 = first ? -7.0 : -3.3, x1 = first ? -21.0 : -21.6, n = first ? 7 : 9, g = 0.32, w = (x0 - x1 - g * (n - 1)) / n;
  for (let i = 0; i < n; i++) s += win(o + x0 - i * (w + g), o + x0 - i * (w + g) - w);
  s += first ? win(o - 23.5, o - 24.5) : win(o - 24.1, o - 24.7);
  return { s, doors };
}
const c1 = carWindows(0, true), c2 = carWindows(-25.6, false);
const cab = rpoly([P(-1.45, 2.4, zw(-1.45) + 0.01), P(-2.5, 3.4, zw(-2.5) + 0.01), P(-4.1, 3.4, 1.61), P(-4.1, 2.4, 1.61)], 3);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E2E6ED"/></linearGradient>
    <linearGradient id="face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6F7FA"/><stop offset="1" stop-color="#D2D8E1"/></linearGradient>
    <linearGradient id="blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9C6E8"/><stop offset="1" stop-color="#7EA3D0"/></linearGradient>
    <linearGradient id="blueF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9EBDE2"/><stop offset="1" stop-color="#7196C7"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4F1FB"/><stop offset="1" stop-color="#A9CAE7"/></linearGradient>
    <linearGradient id="glassF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D6E8F7"/><stop offset="1" stop-color="#8FB4DC"/></linearGradient>
    <linearGradient id="door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E3E7EE"/><stop offset="1" stop-color="#C3CAD5"/></linearGradient>
    <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A5862"/><stop offset="1" stop-color="#36343C"/></linearGradient>
    <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D5DAE0"/><stop offset="1" stop-color="#8E96A0"/></linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>
    <clipPath id="side1"><path d="${rpoly(sidePoly, 3)}"/></clipPath>
    <clipPath id="side2"><path d="${rpoly(quad(-25.6, -50.6, 1.05, 4.2, 1.6), 2)}"/></clipPath>
    <clipPath id="faceClip"><path d="${rpoly(frontPoly, 3)}"/></clipPath>
  </defs>

  <!-- шпалы и рельсы -->
  <g fill="#BDB8AF">${sleepers}</g>
  <path fill="url(#steel)" d="${rail(-0.76)}"/><path fill="#E4E8EC" d="${railTop(-0.76)}"/>
  <path fill="url(#steel)" d="${rail(0.76)}"/><path fill="#E4E8EC" d="${railTop(0.76)}"/>

  <!-- ходовая часть -->
  <path fill="url(#dark)" d="${rpoly(quad(-26.5, -50, 0.62, 1.1, 1.45), 2)}"/>
  ${bogie(-48.1)}${bogie(-28.1)}
  <path fill="url(#dark)" d="${rpoly(quad(-4, -25, 0.62, 1.1, 1.45), 2)}"/>
  ${bogie(-22.4)}

  <!-- второй вагон -->
  <path fill="url(#white)" d="${rpoly(quad(-25.6, -50.6, 1.05, 4.2, 1.6), 2)}"/>
  <g clip-path="url(#side2)">
    <path fill="url(#blue)" d="${rpoly(quad(-25, -51, 1.0, BL, 1.6), 0)}"/>
    <g fill="url(#door)">${c2.doors}</g>
    <path fill="#5F82B5" opacity=".4" filter="url(#soft2)" d="${rpoly(quad(-25, -51, 0.9, 1.3, 1.6), 0)}"/>
    <path fill="#fff" opacity=".6" filter="url(#soft2)" d="${rpoly(quad(-25, -51, 3.82, 4.02, 1.6), 0)}"/>
  </g>
  <!-- переход между вагонами -->
  <path fill="#6A6872" d="${rpoly(quad(-24.9, -25.7, 1.3, 3.95, 1.3), 1)}"/>

  <!-- головной вагон: бок -->
  <path fill="url(#white)" d="${rpoly(sidePoly, 3)}"/>
  <g clip-path="url(#side1)">
    <path fill="url(#blue)" d="${rpoly(sideBlue, 0)}"/>
    <g fill="url(#door)">${c1.doors}</g>
    <path fill="#5F82B5" opacity=".45" filter="url(#soft)" d="${rpoly([P(-25, 0.7, 1.6), P(-1, 0.3, 1.4), P(-1, 1.35, 1.4), P(-25, 1.35, 1.6)], 0)}"/>
    <path fill="#fff" opacity=".7" filter="url(#soft2)" d="${rpoly([P(-25, 3.84, 1.6), P(-3.6, 3.84, 1.6), P(-2.6, 3.6, 1.55), P(-2.4, 3.8, 1.55), P(-3.4, 4.1, 1.6), P(-25, 4.05, 1.6)], 0)}"/>
  </g>
  <!-- лоб -->
  <path fill="url(#face)" d="${rpoly(frontPoly, 3)}"/>
  <g clip-path="url(#faceClip)">
    <path fill="url(#blueF)" d="${rpoly(frontBlue, 0)}"/>
    <path fill="#4E5A70" opacity=".3" filter="url(#soft)" d="${rpoly([...front.map(([x, y]) => P(x, y, -0.2)), ...farC], 0)}"/>
    <path fill="#fff" opacity=".45" filter="url(#soft2)" d="${rpoly([...front.map(([x, y]) => P(x, y, zw(x) - 0.05)), ...front.map(([x, y]) => P(x, y, zw(x) - 0.3)).reverse()], 0)}"/>
    <path fill="url(#dark)" d="${rpoly([P(-1.3, 0.3, 1.5), P(-1.3, 0.3, -1.5), P(0.1, 0.72, -1.4), P(0.1, 0.72, 1.4)], 0)}"/>
  </g>
  <g clip-path="url(#side1)"><path fill="url(#dark)" d="${rpoly([P(-6, 0.4, 1.6), P(-0.2, 0.4, 1.4), P(-0.2, 0.72, 1.4), P(-6, 0.72, 1.6)], 0)}"/></g>
  <path fill="url(#glassF)" d="${rpoly(windshield, 4)}"/>
  <clipPath id="wsClip"><path d="${rpoly(windshield, 4)}"/></clipPath>
  <g clip-path="url(#wsClip)" fill="#fff" opacity=".5" filter="url(#soft2)">
    <path d="${rpoly([P(xAt(3.6), 3.6, 0.9), P(xAt(3.6), 3.6, 0.45), P(xAt(2.3), 2.3, -0.1), P(xAt(2.3), 2.3, 0.35)], 0)}"/>
  </g>
  <path fill="#FFF4D2" d="${lamp(0.75)}"/><path fill="#FFF4D2" d="${lamp(-0.75)}"/>

  <!-- окна -->
  <g fill="url(#glass)">${c2.s}${c1.s}<path d="${cab}"/></g>
  <path fill="#fff" opacity=".35" d="${rpoly(quad(-4.1, -24.6, 3.05, 3.22, 1.615), 0)}"/>
</svg>
`;
fs.writeFileSync(process.argv[2], svg);
console.error("top", fit.top, "scale", fit.s.toFixed(1));
