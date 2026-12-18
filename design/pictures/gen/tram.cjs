const fs = require("fs");
const body = "M86 356H426C446 356 460 364 465 380L468 420C468 429 462 434 453 434H59C50 434 44 429 44 420L47 380C52 364 66 356 86 356Z";
let sleepers = "";
for (let x = 46; x <= 460; x += 20) sleepers += `<rect x="${x}" y="459" width="9" height="6" rx="1.5"/>`;
const wheels = [131.5, 188.5, 323.5, 380.5];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF9EF"/><stop offset="1" stop-color="#F1E2C8"/></linearGradient>
    <linearGradient id="pink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0AFC3"/><stop offset="1" stop-color="#D8849E"/></linearGradient>
    <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2F1EE"/><stop offset="1" stop-color="#D3CFC8"/></linearGradient>
    <linearGradient id="door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EADCC4"/><stop offset="1" stop-color="#D9C6A8"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4F1FB"/><stop offset="1" stop-color="#A9CAE7"/></linearGradient>
    <linearGradient id="rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D3D8DE"/><stop offset="1" stop-color="#959CA6"/></linearGradient>
    <linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A5862"/><stop offset="1" stop-color="#36343C"/></linearGradient>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
    <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5"/></filter>
    <clipPath id="bodyClip"><path d="${body}"/></clipPath>
    <clipPath id="glassClip">
      <path d="M48 386C50 377 56 371 66 371H74V404H47Z"/>
      <rect x="118" y="371" width="38" height="33" rx="3"/><rect x="160" y="371" width="38" height="33" rx="3"/><rect x="202" y="371" width="38" height="33" rx="3"/>
      <rect x="284" y="371" width="32" height="33" rx="3"/><rect x="320" y="371" width="32" height="33" rx="3"/><rect x="356" y="371" width="32" height="33" rx="3"/>
      <path d="M432 369H446C456 369 461 375 463 384L465.5 412H432Z"/>
      <rect x="81" y="375" width="14" height="38" rx="2"/><rect x="97" y="375" width="14" height="38" rx="2"/>
      <rect x="247" y="375" width="14" height="38" rx="2"/><rect x="263" y="375" width="14" height="38" rx="2"/>
      <rect x="395" y="375" width="14" height="38" rx="2"/><rect x="411" y="375" width="14" height="38" rx="2"/>
    </clipPath>
  </defs>

  <!-- рельс со шпалами -->
  <g fill="#9C8770">${sleepers}</g>
  <rect x="40" y="447" width="432" height="6" rx="2" fill="url(#rail)"/>
  <rect x="40" y="453" width="432" height="3" fill="#7D848E"/>
  <rect x="40" y="456" width="432" height="3.5" rx="1" fill="#959CA6"/>

  <!-- тележки -->
  <rect x="120" y="427" width="80" height="13" rx="5" fill="url(#dark)"/>
  <rect x="312" y="427" width="80" height="13" rx="5" fill="url(#dark)"/>
  ${wheels.map((x) => `<circle cx="${x}" cy="436.5" r="10.5" fill="#44424A"/><circle cx="${x}" cy="436.5" r="4.5" fill="#A3AAB4"/>`).join("")}

  <!-- токоприёмник-ромб -->
  <rect x="268" y="350" width="8" height="7" rx="2" fill="#B9B4AC"/><rect x="292" y="350" width="8" height="7" rx="2" fill="#B9B4AC"/>
  <path fill="none" stroke="#55535C" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M272 351L254 330L278 309M296 351L314 330L290 309M254 330L314 330"/>
  <path fill="none" stroke="#55535C" stroke-width="3" stroke-linecap="round" d="M266 351H302"/>
  <rect x="266" y="303" width="36" height="6" rx="3" fill="url(#dark)"/>

  <!-- ящик на крыше -->
  <rect x="128" y="350" width="104" height="8" rx="4" fill="url(#roof)"/>

  <!-- кузов: кремовый верх, розовый низ, серая крыша -->
  <path fill="url(#cream)" d="${body}"/>
  <g clip-path="url(#bodyClip)">
    <rect x="40" y="350" width="440" height="16" fill="url(#roof)"/>
    <rect x="40" y="409" width="440" height="30" fill="url(#pink)"/>
    <path fill="#B8647F" opacity=".4" filter="url(#soft)" d="M30 422C150 430 350 430 490 422L490 450L30 450Z"/>
    <path fill="#B8647F" opacity=".25" filter="url(#soft)" d="M466 360C478 390 478 420 468 444L490 444L490 360Z"/>
    <path fill="#fff" opacity=".5" filter="url(#soft2)" d="M80 358H430C440 358 446 360 450 363H70C72 360 76 358 80 358Z"/>
  </g>

  <!-- двери -->
  <rect x="78" y="371" width="36" height="63" rx="2.5" fill="url(#door)"/>
  <rect x="244" y="371" width="36" height="63" rx="2.5" fill="url(#door)"/>
  <rect x="392" y="371" width="36" height="63" rx="2.5" fill="url(#door)"/>
  <path fill="none" stroke="#C4AE8C" stroke-width="1.6" stroke-linecap="round" d="M96 373V433M262 373V433M410 373V433"/>

  <!-- стёкла -->
  <rect x="0" y="360" width="512" height="60" fill="url(#glass)" clip-path="url(#glassClip)"/>
  <g clip-path="url(#glassClip)">
    <path fill="none" stroke="#FFF9EF" stroke-width="2" d="M110 381H392"/>
    <g fill="#fff" opacity=".45" filter="url(#soft2)">
      <path d="M58 366L70 366L54 410L42 410Z"/>
      <path d="M128 366L144 366L128 410L112 410Z"/><path d="M170 366L186 366L170 410L154 410Z"/><path d="M212 366L228 366L212 410L196 410Z"/>
      <path d="M292 366L306 366L290 410L276 410Z"/><path d="M328 366L342 366L326 410L312 410Z"/><path d="M364 366L378 366L362 410L348 410Z"/>
      <path d="M440 366L452 366L438 414L426 414Z"/>
      <path d="M86 370L94 370L86 416L78 416Z"/><path d="M252 370L260 370L252 416L244 416Z"/><path d="M400 370L408 370L400 416L392 416Z"/>
    </g>
  </g>
  <path fill="none" stroke="#F1E2C8" stroke-width="3" d="M452 369V412"/>

  <!-- фара и фонарь -->
  <circle cx="462" cy="423" r="4" fill="#FFF4D2"/>
  <rect x="45" y="419" width="5" height="9" rx="2" fill="#E58894"/>
</svg>
`;
fs.writeFileSync(process.argv[2], svg);
