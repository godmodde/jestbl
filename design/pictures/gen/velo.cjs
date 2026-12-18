// генератор velosiped.svg: спицы и цепь считаются, остальное руками
const fs = require("fs");
const f = (n) => +n.toFixed(1);
const R = [132, 378], F = [377, 378], BB = [233, 395];
function spokes([cx, cy]) {
  let d = "";
  for (let k = 0; k < 16; k++) for (const s of [1, -1]) {
    const a = (k * 22.5 + (s > 0 ? 0 : 11.25)) * Math.PI / 180, b = a + s * 1.46;
    d += `M${f(cx + 7 * Math.cos(a))} ${f(cy + 7 * Math.sin(a))}L${f(cx + 72.5 * Math.cos(b))} ${f(cy + 72.5 * Math.sin(b))}`;
  }
  return d;
}
// внешние касательные двух окружностей
function tang(c1, r1, c2, r2, side) {
  const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy);
  const base = Math.atan2(dy, dx), g = Math.acos((r1 - r2) / d);
  const a = base + side * g;
  return [[c1[0] + r1 * Math.cos(a), c1[1] + r1 * Math.sin(a)], [c2[0] + r2 * Math.cos(a), c2[1] + r2 * Math.sin(a)]];
}
const r1 = 23, r2 = 9;
const [t1, t2] = tang(BB, r1, R, r2, -1), [b1, b2] = tang(BB, r1, R, r2, 1);
const chain = `M${f(t1[0])} ${f(t1[1])}L${f(t2[0])} ${f(t2[1])}A${r2} ${r2} 0 0 0 ${f(b2[0])} ${f(b2[1])}L${f(b1[0])} ${f(b1[1])}A${r1} ${r1} 0 1 0 ${f(t1[0])} ${f(t1[1])}Z`;
const wheel = ([cx, cy], id) => `
  <g>
    <circle cx="${cx}" cy="${cy}" r="80" fill="none" stroke="url(#tyre)" stroke-width="9"/>
    <circle cx="${cx}" cy="${cy}" r="74" fill="none" stroke="url(#rim)" stroke-width="4"/>
    <path fill="none" stroke="#AEB5BE" stroke-width="1.1" stroke-linecap="round" d="${spokes([cx, cy])}"/>
    <circle cx="${cx}" cy="${cy}" r="8" fill="url(#rim)"/>
    <circle cx="${cx}" cy="${cy}" r="3" fill="#7D848E"/>
    <path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".3" d="M${f(cx + 81 * Math.cos(3.6))} ${f(cy + 81 * Math.sin(3.6))}A81 81 0 0 1 ${f(cx + 81 * Math.cos(4.4))} ${f(cy + 81 * Math.sin(4.4))}"/>
  </g>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="frame" gradientUnits="userSpaceOnUse" x1="0" y1="250" x2="0" y2="400"><stop offset="0" stop-color="#9DBDE4"/><stop offset="1" stop-color="#6E94C6"/></linearGradient>
    <linearGradient id="tyre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A5A64"/><stop offset="1" stop-color="#34343C"/></linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4E8ED"/><stop offset="1" stop-color="#A3ABB5"/></linearGradient>
    <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E4E8ED"/><stop offset="1" stop-color="#9AA2AD"/></linearGradient>
    <linearGradient id="saddle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#76655E"/><stop offset="1" stop-color="#4A3E3A"/></linearGradient>
  </defs>

  <!-- дальний шатун с педалью -->
  <path fill="none" stroke="#8E959F" stroke-width="6" stroke-linecap="round" d="M${BB[0]} ${BB[1]}L198 370"/>
  <rect x="189" y="367" width="18" height="6" rx="2" fill="#6A6A73"/>

  <!-- колёса -->${wheel(R)}${wheel(F)}

  <!-- задняя звёздочка, цепь, передняя звезда -->
  <circle cx="${R[0]}" cy="${R[1]}" r="${r2}" fill="#8A919B"/>
  <path fill="none" stroke="#55555E" stroke-width="3" stroke-linejoin="round" d="${chain}"/>
  <circle cx="${BB[0]}" cy="${BB[1]}" r="${r1 - 2}" fill="none" stroke="url(#steel)" stroke-width="5"/>
  <circle cx="${BB[0]}" cy="${BB[1]}" r="14" fill="none" stroke="#B7BEC7" stroke-width="2"/>

  <!-- рама: перья, подседельная, нижняя и верхняя трубы -->
  <g fill="none" stroke="url(#frame)" stroke-linecap="round" stroke-linejoin="round">
    <path stroke-width="6.5" d="M199 280L${R[0]} ${R[1]}"/>
    <path stroke-width="7" d="M${BB[0]} ${BB[1]}L${R[0]} ${R[1]}"/>
    <path stroke-width="11" d="M${BB[0]} ${BB[1]}L196 270"/>
    <path stroke-width="13" d="M336 286L${BB[0]} ${BB[1]}"/>
    <path stroke-width="10.5" d="M197 272L330 262"/>
    <path stroke-width="13" d="M328.5 257L338.5 292"/>
    <path stroke-width="8" d="M338 290L348 323C355 346 368 356 ${F[0]} ${F[1]}"/>
  </g>
  <!-- объём труб: светлая полоса сверху, тень снизу -->
  <g fill="none" stroke-linecap="round">
    <path stroke="#fff" stroke-width="2.4" opacity=".45" d="M202 268.8L320 260M236 386L328 288M227 386L194 278M334 262L338 276"/>
    <path stroke="#5B7FAE" stroke-width="2.4" opacity=".35" d="M204 276L322 267M241 393L338 292"/>
  </g>
  <circle cx="${BB[0]}" cy="${BB[1]}" r="7" fill="#7F99BD"/>

  <!-- подседельный штырь и седло -->
  <path fill="none" stroke="url(#steel)" stroke-width="6.5" stroke-linecap="round" d="M196 270L183 226"/>
  <path fill="url(#saddle)" d="M148 221C148 213 160 210 176 210C196 210 207 214 218 218C221 220 220 223 215 224C200 226 190 228 176 230C160 232 148 230 148 221Z"/>
  <path fill="#fff" opacity=".22" d="M156 216C166 212 186 212 200 214C186 215 170 216 156 219Z"/>

  <!-- вынос и руль -->
  <path fill="none" stroke="url(#steel)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M327 258L325 249L347 242"/>
  <path fill="none" stroke="url(#steel)" stroke-width="5.5" stroke-linecap="round" d="M347 242C353 236 351 229 341 228L312 226"/>
  <path fill="none" stroke="#6A564C" stroke-width="9" stroke-linecap="round" d="M316 226L296 225"/>
  <path fill="none" stroke="#8A919B" stroke-width="2.4" stroke-linecap="round" d="M336 231L318 238"/>

  <!-- ближний шатун с педалью -->
  <path fill="none" stroke="url(#steel)" stroke-width="7" stroke-linecap="round" d="M${BB[0]} ${BB[1]}L268 420"/>
  <circle cx="${BB[0]}" cy="${BB[1]}" r="5" fill="#C9CFD6"/>
  <rect x="257" y="416" width="23" height="8" rx="2.5" fill="#4A4A52"/>
</svg>
`;
fs.writeFileSync(process.argv[2], svg);
