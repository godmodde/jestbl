// перспектива: камера, проекция, подгонка в рамку, пути со скруглёнными углами
const f1 = (n) => +n.toFixed(1);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
function camera(C, T) {
  const w = norm(sub(T, C)), u = norm(cross(w, [0, 1, 0])), v = cross(u, w);
  let s = 1, ox = 0, oy = 0;
  const raw = (P) => { const d = sub(P, C), z = dot(d, w); return [dot(d, u) / z, -dot(d, v) / z]; };
  const cam = (P) => { const [x, y] = raw(P); return [x * s + ox, y * s + oy]; };
  // подогнать: точки pts по ширине в [x0,x1], низ = yb
  cam.fit = (pts, x0, x1, yb, hmax) => {
    const r = pts.map(raw), xs = r.map((p) => p[0]), ys = r.map((p) => p[1]);
    const w0 = Math.min(...xs), w1 = Math.max(...xs), h0 = Math.min(...ys), h1 = Math.max(...ys);
    s = Math.min((x1 - x0) / (w1 - w0), hmax / (h1 - h0));
    ox = (x0 + x1) / 2 - s * (w0 + w1) / 2; oy = yb - s * h1;
    return { top: f1(oy + s * h0), s };
  };
  return cam;
}
// многоугольник со скруглёнными углами (r в px); rs — массив радиусов или число
function rpoly(pts, rs = 0, closed = true) {
  const n = pts.length, R = (i) => (Array.isArray(rs) ? rs[i] : rs);
  let d = "";
  for (let i = 0; i < n; i++) {
    const p = pts[i], r = R(i);
    const a0 = pts[(i - 1 + n) % n], b0 = pts[(i + 1) % n];
    if (!closed && (i === 0 || i === n - 1) || !r || !Math.hypot(a0[0] - p[0], a0[1] - p[1]) || !Math.hypot(b0[0] - p[0], b0[1] - p[1])) { d += (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1]); continue; }
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, la / 2), rb = Math.min(r, lb / 2);
    const s = [p[0] + (a[0] - p[0]) * ra / la, p[1] + (a[1] - p[1]) * ra / la];
    const e = [p[0] + (b[0] - p[0]) * rb / lb, p[1] + (b[1] - p[1]) * rb / lb];
    d += (i ? "L" : "M") + f1(s[0]) + " " + f1(s[1]) + "Q" + f1(p[0]) + " " + f1(p[1]) + " " + f1(e[0]) + " " + f1(e[1]);
  }
  return d + (closed ? "Z" : "");
}
module.exports = { camera, rpoly, f1 };
