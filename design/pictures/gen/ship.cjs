const fs = require("fs");
const hull = "M54 392C150 399 330 399 412 391C440 388 458 382 472 374L450 438C330 442 160 442 84 438C64 432 54 414 54 392Z";
let water = "M40 433";
for (let i = 0; i < 12; i++) water += i ? `T${76 + i * 36} 433` : "Q58 427 76 433";
water += "L472 452Q472 460 464 460H48Q40 460 40 452Z";
const ports = Array.from({ length: 11 }, (_, i) => 136 + i * 24);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9DBCE2"/><stop offset="1" stop-color="#6A8FC2"/></linearGradient>
    <linearGradient id="boot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBAAC0"/><stop offset="1" stop-color="#D38AA4"/></linearGradient>
    <linearGradient id="white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E2E6ED"/></linearGradient>
    <linearGradient id="funnel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F8E6AE"/><stop offset=".6" stop-color="#EDCB7A"/><stop offset="1" stop-color="#D9B053"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4F1FB"/><stop offset="1" stop-color="#A9CAE7"/></linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D3E7F7"/><stop offset="1" stop-color="#A6C8E8"/></linearGradient>
    <linearGradient id="mast" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9CED5"/><stop offset="1" stop-color="#959CA6"/></linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>
    <clipPath id="hullClip"><path d="${hull}"/></clipPath>
    <clipPath id="houseClip"><rect x="118" y="356" width="274" height="44" rx="4"/><rect x="176" y="326" width="124" height="30"/><path d="M300 308H344C348 308 351 311 352 315L356 356H300Z"/></clipPath>
    <clipPath id="fA"><path d="M201 327L191 258H217L227 327Z"/></clipPath>
    <clipPath id="fB"><path d="M249 327L239 252H265L275 327Z"/></clipPath>
    <clipPath id="waterClip"><path d="${water}"/></clipPath>
  </defs>

  <!-- мачты и штаги -->
  <path fill="none" stroke="#B3BAC4" stroke-width="1.4" stroke-linecap="round" d="M412 262L470 375M88 280L56 391"/>
  <path fill="none" stroke="url(#mast)" stroke-width="4" stroke-linecap="round" d="M418 390L412 262M92 396L88 280"/>
  <path fill="none" stroke="url(#mast)" stroke-width="2.6" stroke-linecap="round" d="M404 290H422M80 304H98"/>

  <!-- трубы -->
  <path fill="url(#funnel)" d="M201 327L191 258H217L227 327Z"/>
  <path fill="url(#funnel)" d="M249 327L239 252H265L275 327Z"/>
  <g clip-path="url(#fA)"><rect x="180" y="250" width="60" height="18" fill="#57555E"/><rect x="180" y="268" width="60" height="5" fill="#9DBCE2"/></g>
  <g clip-path="url(#fB)"><rect x="230" y="244" width="60" height="18" fill="#57555E"/><rect x="230" y="262" width="60" height="5" fill="#9DBCE2"/></g>

  <!-- надстройка: нижняя рубка, верхняя рубка, рубка рулевого -->
  <rect x="118" y="356" width="274" height="44" rx="4" fill="url(#white)"/>
  <rect x="176" y="326" width="124" height="30" fill="url(#white)"/>
  <path fill="url(#white)" d="M300 308H344C348 308 351 311 352 315L356 356H300Z"/>
  <g clip-path="url(#houseClip)" fill="#9AA6B8" opacity=".45" filter="url(#soft2)">
    <rect x="110" y="352" width="300" height="10"/><rect x="170" y="322" width="140" height="10"/><rect x="296" y="302" width="64" height="10"/>
    <path d="M384 356L400 356L400 400L380 400Z"/>
  </g>
  <!-- палубы-козырьки -->
  <rect x="108" y="351" width="294" height="7" rx="3.5" fill="url(#white)"/>
  <rect x="168" y="322" width="134" height="6" rx="3" fill="url(#white)"/>
  <rect x="295" y="303" width="64" height="6" rx="3" fill="url(#white)"/>

  <!-- иллюминаторы и окна -->
  <g fill="url(#glass)" stroke="#F2F4F7" stroke-width="2.5">${ports.map((x) => `<circle cx="${x}" cy="377" r="6.5"/>`).join("")}</g>
  <g fill="url(#glass)">
    <rect x="184" y="333" width="17" height="12" rx="2.5"/><rect x="208" y="333" width="17" height="12" rx="2.5"/><rect x="232" y="333" width="17" height="12" rx="2.5"/><rect x="256" y="333" width="17" height="12" rx="2.5"/><rect x="280" y="333" width="15" height="12" rx="2.5"/>
    <rect x="306" y="315" width="13" height="16" rx="2.5"/><rect x="323" y="315" width="13" height="16" rx="2.5"/><path d="M340 315H347C348.5 315 349.5 316 349.6 317.5L350.8 331H340Z"/>
  </g>
  <g fill="#fff" opacity=".7">${ports.map((x) => `<circle cx="${x - 2}" cy="375" r="1.8"/>`).join("")}</g>

  <!-- шлюпка на шлюпбалках -->
  <path fill="none" stroke="#A9B0BA" stroke-width="2.4" stroke-linecap="round" d="M120 351V332Q120 328 124 328M162 351V332Q162 328 158 328"/>
  <path fill="url(#white)" d="M110 336C126 338 156 338 172 336C168 345 160 350 150 350H132C121 350 114 345 110 336Z"/>
  <path fill="none" stroke="#9DBCE2" stroke-width="2.4" stroke-linecap="round" d="M111 337C126 339 156 339 171 337"/>
  <path fill="#9AA6B8" opacity=".35" d="M116 344C130 346 156 346 168 343C164 348 158 350 150 350H132C124 350 119 348 116 344Z"/>

  <!-- лееры на палубе -->
  <path fill="none" stroke="#C3CAD3" stroke-width="1.6" stroke-linecap="round" d="M60 383C80 385 100 386 116 387M394 384C420 382 444 376 464 368M66 384V392M86 385.5V394M106 386.5V395M406 383V391M426 380.5V389M446 375.5V384"/>

  <!-- корпус -->
  <path fill="url(#hull)" d="${hull}"/>
  <g clip-path="url(#hullClip)">
    <path fill="#4F6E9E" opacity=".35" filter="url(#soft)" d="M40 408C160 414 340 414 480 406V450H40Z"/>
    <path fill="url(#boot)" d="M40 420C160 425 340 425 480 418V450H40Z"/>
    <path fill="none" stroke="#FFFFFF" stroke-width="3" opacity=".85" d="M54 396C150 403 330 403 412 395C440 392 458 386 474 378"/>
    <path fill="#fff" opacity=".35" filter="url(#soft2)" d="M70 402C160 408 330 408 420 400L420 405C330 413 160 413 70 407Z"/>
  </g>
  <circle cx="452" cy="390" r="3.5" fill="#4F6E9E"/>

  <!-- вода -->
  <path fill="url(#water)" d="${water}"/>
  <g clip-path="url(#waterClip)">
    <path fill="#6A8FC2" opacity=".3" filter="url(#soft2)" d="M80 430C180 437 340 437 452 430L452 440C340 446 180 446 80 440Z"/>
  </g>
  <path fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7" d="M70 446Q82 442 94 446M188 450Q202 446 216 450M318 446Q330 442 342 446M410 452Q422 448 434 452"/>
</svg>
`;
fs.writeFileSync(process.argv[2], svg);
