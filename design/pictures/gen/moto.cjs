const fs = require("fs");
const f = (n) => +n.toFixed(1);
const R = [114, 399], F = [397, 399];
function spokes([cx, cy], n, r0, r1, tw) {
  let d = "";
  for (let k = 0; k < n; k++) for (const s of [1, -1]) {
    const a = (k * 360 / n + (s > 0 ? 0 : 180 / n)) * Math.PI / 180, b = a + s * tw;
    d += `M${f(cx + r0 * Math.cos(a))} ${f(cy + r0 * Math.sin(a))}L${f(cx + r1 * Math.cos(b))} ${f(cy + r1 * Math.sin(b))}`;
  }
  return d;
}
const arcPt = ([cx, cy], r, deg) => [f(cx + r * Math.cos(deg * Math.PI / 180)), f(cy + r * Math.sin(deg * Math.PI / 180))];
const band = (c, r0, r1, a0, a1) => {
  const p = arcPt(c, r1, a0), q = arcPt(c, r1, a1), s = arcPt(c, r0, a1), t = arcPt(c, r0, a0);
  return `M${p}A${r1} ${r1} 0 0 1 ${q}L${s}A${r0} ${r0} 0 0 0 ${t}Z`;
};
const wheel = (c) => `
    <circle cx="${c[0]}" cy="${c[1]}" r="54.5" fill="none" stroke="url(#tyre)" stroke-width="17"/>
    <circle cx="${c[0]}" cy="${c[1]}" r="44" fill="none" stroke="url(#chrome)" stroke-width="4.5"/>
    <path fill="none" stroke="#B9C0C8" stroke-width="1.3" d="${spokes(c, 18, 9, 42, 0.62)}"/>
    <path fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".28" d="M${arcPt(c, 58, 200)}A58 58 0 0 1 ${arcPt(c, 58, 250)}"/>`;
// рёбра цилиндра
let fins = "";
for (let y = 324; y <= 356; y += 6) {
  const t = (y - 316) / 46, xl = 252 + (246 - 252) * t + 1, xr = 326 + (314 - 326) * t - 1;
  fins += `M${f(xl)} ${y}L${f(xr)} ${y}`;
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="paint" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#F3B6C8"/><stop offset="1" stop-color="#D5829F"/></linearGradient>
    <linearGradient id="tyre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55555F"/><stop offset="1" stop-color="#2F2F37"/></linearGradient>
    <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F4F7"/><stop offset=".55" stop-color="#C3C9D1"/><stop offset="1" stop-color="#8F98A3"/></linearGradient>
    <linearGradient id="alu" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#D6DBE1"/><stop offset="1" stop-color="#8E97A2"/></linearGradient>
    <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55525C"/><stop offset="1" stop-color="#34323A"/></linearGradient>
    <linearGradient id="seat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A5560"/><stop offset="1" stop-color="#2F2C34"/></linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>
    <clipPath id="tankClip"><path d="M338 286C338 272 322 263 294 262C266 261 242 268 226 284C222 290 222 300 226 306C256 312 304 310 336 300C340 296 340 290 338 286Z"/></clipPath>
    <clipPath id="engClip"><path d="M232 360L318 356C326 356 330 364 328 376L320 410C318 418 312 422 302 422L238 424C226 424 218 418 216 408L214 384C214 370 220 360 232 360Z"/></clipPath>
  </defs>

  <!-- колёса -->
  <g>${wheel(R)}${wheel(F)}
    <circle cx="${R[0]}" cy="${R[1]}" r="15" fill="url(#alu)"/>
    <circle cx="${F[0]}" cy="${F[1]}" r="23" fill="none" stroke="#D3D8DE" stroke-width="7" opacity=".95"/>
    <circle cx="${F[0]}" cy="${F[1]}" r="10" fill="url(#alu)"/>
    <circle cx="${R[0]}" cy="${R[1]}" r="4" fill="#6E7680"/><circle cx="${F[0]}" cy="${F[1]}" r="4" fill="#6E7680"/>
  </g>

  <!-- крылья -->
  <path fill="url(#paint)" d="${band(R, 66, 73, 185, 300)}"/>
  <path fill="url(#paint)" d="${band(F, 66, 73, 215, 330)}"/>
  <path fill="#fff" opacity=".35" d="${band(R, 70, 72, 215, 280)}"/>
  <path fill="#fff" opacity=".35" d="${band(F, 70, 72, 235, 300)}"/>
  <!-- задний фонарь -->
  <rect x="44" y="349" width="13" height="9" rx="3" fill="#E58894" transform="rotate(-30 50 353)"/>

  <!-- рама: подрамник, нижняя труба, маятник -->
  <g fill="none" stroke="url(#dark)" stroke-linecap="round" stroke-linejoin="round">
    <path stroke-width="6" d="M224 318L104 306"/>
    <path stroke-width="9" d="M344 294L326 360L322 404L238 424"/>
    <path stroke-width="10" d="M216 392L${R[0]} ${R[1]}"/>
  </g>
  <!-- амортизатор -->
  <path fill="none" stroke="url(#chrome)" stroke-width="6" stroke-linecap="round" d="M140 394L128 310"/>
  <path fill="none" stroke="#9AA2AD" stroke-width="3" stroke-linecap="round" d="M125 324L141 322M126 332L142 330M127 340L143 338M128 348L144 346M129 356L145 354M130 364L146 362M131 372L147 370"/>
  <!-- цепь -->
  <path fill="none" stroke="#55555E" stroke-width="3" d="M222 387L114 384M222 405L114 414"/>
  <circle cx="222" cy="396" r="9" fill="#6E7680"/>

  <!-- аккумуляторный ящик под сиденьем -->
  <path fill="url(#dark)" d="M148 310L238 314L240 356L222 388L198 386C176 374 158 350 148 310Z"/>
  <!-- боковая крышка -->
  <path fill="url(#paint)" d="M178 310L222 310C228 330 224 344 214 350L188 350C178 340 173 324 178 310Z"/>
  <!-- сиденье -->
  <path fill="url(#seat)" d="M240 298C222 288 190 283 156 283C128 283 108 285 98 289C90 293 90 304 96 308C100 312 108 312 116 312L238 315Z"/>
  <path fill="#fff" opacity=".18" filter="url(#soft2)" d="M110 289C140 285 190 285 226 292C190 291 140 291 110 293Z"/>
  <path fill="none" stroke="#24222A" stroke-width="2" stroke-linecap="round" opacity=".6" d="M100 300C140 302 190 304 236 308"/>

  <!-- двигатель: картер, цилиндр с рёбрами, карбюратор -->
  <rect x="220" y="328" width="30" height="26" rx="8" fill="url(#dark)"/>
  <circle cx="230" cy="341" r="10" fill="url(#alu)"/>
  <path fill="url(#alu)" d="M246 362L252 322C252 318 256 316 260 316L320 316C324 316 327 319 326 323L314 362Z"/>
  <path fill="none" stroke="#858D98" stroke-width="2.6" stroke-linecap="round" d="${fins}"/>
  <path fill="url(#chrome)" d="M254 308C254 304 258 302 262 302L318 302C322 302 326 305 325 309L324 316L254 316Z"/>
  <path fill="url(#alu)" d="M232 360L318 356C326 356 330 364 328 376L320 410C318 418 312 422 302 422L238 424C226 424 218 418 216 408L214 384C214 370 220 360 232 360Z"/>
  <g clip-path="url(#engClip)">
    <path fill="#6E7682" opacity=".45" filter="url(#soft)" d="M210 404C250 412 300 410 334 398L334 440L210 440Z"/>
  </g>
  <circle cx="262" cy="390" r="21" fill="url(#chrome)"/>
  <circle cx="262" cy="390" r="15" fill="none" stroke="#fff" stroke-width="2" opacity=".5"/>
  <circle cx="306" cy="394" r="11" fill="url(#chrome)"/>

  <!-- выхлоп: коллектор и глушитель -->
  <path fill="none" stroke="url(#chrome)" stroke-width="9" stroke-linecap="round" d="M322 330C342 346 342 392 322 414C314 422 300 426 286 426L246 428"/>
  <path fill="url(#chrome)" d="M254 418L104 404C97 404 95 408 95 412C95 417 97 420 104 420L254 436C260 436 262 432 262 427C262 422 260 418 254 418Z"/>
  <path fill="#fff" opacity=".55" filter="url(#soft2)" d="M118 407L246 420L246 423L118 410Z"/>
  <ellipse cx="97" cy="412" rx="2.5" ry="7" fill="#7E8691"/>
  <!-- подножка -->
  <rect x="204" y="403" width="22" height="7" rx="3" fill="#3A3840"/>

  <!-- вилка -->
  <path fill="none" stroke="url(#dark)" stroke-width="11" stroke-linecap="round" d="M${F[0]} ${F[1]}L365 337"/>
  <path fill="none" stroke="url(#chrome)" stroke-width="8" stroke-linecap="round" d="M366 339L337 282"/>

  <!-- бак -->
  <path fill="url(#paint)" d="M338 286C338 272 322 263 294 262C266 261 242 268 226 284C222 290 222 300 226 306C256 312 304 310 336 300C340 296 340 290 338 286Z"/>
  <g clip-path="url(#tankClip)">
    <path fill="#B5607F" opacity=".45" filter="url(#soft)" d="M220 300C260 306 310 304 344 290L344 320L220 320Z"/>
    <path fill="#fff" opacity=".5" filter="url(#soft2)" d="M250 272C266 266 290 265 312 268C292 270 268 274 252 280Z"/>
  </g>
  <rect x="236" y="282" width="26" height="14" rx="7" fill="#3E3B44" opacity=".85"/>

  <!-- руль и зеркало -->
  <path fill="none" stroke="url(#chrome)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M331 270L327 256C322 249 312 248 298 250"/>
  <path fill="none" stroke="#3A3840" stroke-width="9" stroke-linecap="round" d="M302 250L287 252"/>
  <path fill="none" stroke="#9AA2AD" stroke-width="2.4" stroke-linecap="round" d="M318 253L305 259"/>
  <path fill="none" stroke="url(#chrome)" stroke-width="2.6" stroke-linecap="round" d="M320 252L313 224"/>
  <ellipse cx="311" cy="218" rx="10" ry="6.5" fill="url(#dark)" transform="rotate(-12 311 218)"/>

  <!-- фара -->
  <path fill="url(#chrome)" d="M372 276C354 276 342 284 342 294C342 304 354 312 372 312Z"/>
  <ellipse cx="372" cy="294" rx="5.5" ry="18" fill="#FFF4D2"/>
  <ellipse cx="373" cy="290" rx="2" ry="9" fill="#fff" opacity=".8"/>
  <path fill="#fff" opacity=".45" filter="url(#soft2)" d="M350 286C354 281 362 279 368 279C362 282 356 286 353 291Z"/>
</svg>
`;
fs.writeFileSync(process.argv[2], svg);
