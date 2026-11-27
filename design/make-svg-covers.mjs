// Couvertures dessinées (provisoires) pour les nouvelles histoires, format 2:3 (600x900).
// À remplacer par les illustrations ChatGPT (voir BRAND.md).  Lancer : node design/make-svg-covers.mjs
import fs from "node:fs";

const STAR = "M0-12L3-3 12 0 3 3 0 12-3 3-12 0-3-3Z";
const HEART = "M0-20C-25-60-90-40-70 10-55 45 0 80 0 100 0 80 55 45 70 10 90-40 25-60 0-20Z";
const spine = `<rect width="26" height="900" fill="#000" opacity=".12"/><rect x="26" width="3" height="900" fill="#fff" opacity=".22"/>`;
const stars = (pts, fill = "#fff") =>
  `<g fill="${fill}">${pts.map(([x, y, s = 1, o = 1]) => `<path d="${STAR}" transform="translate(${x} ${y}) scale(${s})" opacity="${o}"/>`).join("")}</g>`;
const cloud = (x, y, s = 1, o = 0.9) =>
  `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity="${o}"><circle cx="0" cy="0" r="30"/><circle cx="40" cy="-14" r="40"/><circle cx="80" cy="4" r="28"/><rect x="-28" y="0" width="136" height="30" rx="15"/></g>`;
const frame = (top, bottom, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect width="600" height="900" fill="url(#bg)"/>${body}${spine}</svg>`;
const kid = (x, y, s = 1, shirt = "#f26f4f", extra = "") =>
  `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="10" width="52" height="70" rx="22" fill="${shirt}"/><rect x="-22" y="70" width="16" height="44" rx="8" fill="#2a2463"/><rect x="6" y="70" width="16" height="44" rx="8" fill="#2a2463"/><circle cy="-18" r="30" fill="#e8b48c"/><path d="M-30-24C-28-56 28-56 30-24C18-40-18-40-30-24Z" fill="#5a3b2e"/>${extra}</g>`;
const windows = (list, w = 18, h = 24) => list.map(([x, y]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`).join("");

const covers = {
  pompier: frame(
    "#ffe9dc",
    "#f59a76",
    `<circle cx="470" cy="170" r="70" fill="#f5c451"/>${cloud(90, 170)}
    <rect x="452" y="360" width="26" height="250" fill="#8a5a3c"/><circle cx="465" cy="330" r="95" fill="#7cb46b"/><circle cx="405" cy="370" r="58" fill="#6aa65c"/><circle cx="520" cy="372" r="58" fill="#6aa65c"/>
    <g transform="translate(468 270)"><ellipse rx="24" ry="17" fill="#f2a65a"/><circle cx="-20" cy="-13" r="14" fill="#f2a65a"/><path d="M-31-22l4-15 9 11zM-14-24l6-13 4 14z" fill="#f2a65a"/></g>
    <rect y="720" width="600" height="180" fill="#6b4a3a" opacity=".3"/>
    <g transform="translate(60 560)">
      <rect y="40" width="330" height="120" rx="18" fill="#e0402f"/><rect x="250" width="120" height="160" rx="18" fill="#e0402f"/>
      <rect x="268" y="18" width="84" height="56" rx="10" fill="#bfe6ff"/><rect y="118" width="370" height="16" fill="#f5c451"/>
      <rect x="290" y="-14" width="40" height="14" rx="6" fill="#4f7cff"/>
      <circle cx="70" cy="165" r="34" fill="#2a2463"/><circle cx="70" cy="165" r="13" fill="#cbc5ef"/><circle cx="300" cy="165" r="34" fill="#2a2463"/><circle cx="300" cy="165" r="13" fill="#cbc5ef"/>
      <g transform="translate(40 40) rotate(-34)" fill="#fff"><rect width="300" height="10"/><rect y="40" width="300" height="10"/>${[20, 70, 120, 170, 220, 270].map((x) => `<rect x="${x}" width="8" height="50"/>`).join("")}</g>
    </g>
    ${kid(330, 470, 0.8, "#2a2463", `<path d="M-34-30Q0-70 34-30L30-22H-30Z" fill="#e0402f"/><rect x="-6" y="-58" width="12" height="10" rx="3" fill="#f5c451"/>`)}
    <path d="M160 500Q300 330 430 300" stroke="#7cc4ff" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="2 18"/>`,
  ),

  police: frame(
    "#dbe6ff",
    "#3a3086",
    `${stars([[90, 110, 1, 0.8], [520, 90], [300, 160, 0.7, 0.7], [450, 230, 0.8, 0.6]])}
    <circle cx="480" cy="170" r="54" fill="#fff3c4"/>
    <g fill="#2a2463" opacity=".55"><rect x="30" y="470" width="110" height="300"/><rect x="150" y="410" width="90" height="360"/><rect x="380" y="440" width="100" height="330"/><rect x="490" y="500" width="90" height="270"/></g>
    <g fill="#f5c451" opacity=".8">${windows([[50, 500], [90, 500], [50, 560], [90, 620], [170, 440], [205, 500], [170, 560], [400, 470], [440, 530], [400, 600], [510, 530], [545, 600]])}</g>
    <g transform="translate(300 420)">
      <path d="M0-150L40-62 135-50 64 14 82 110 0 62-82 110-64 14-135-50-40-62Z" fill="#f5c451" stroke="#e0a92f" stroke-width="8" stroke-linejoin="round"/>
      <circle r="52" fill="#3a3086"/><circle r="40" fill="#f5c451"/><path d="${STAR}" transform="scale(2.4)" fill="#3a3086"/>
    </g>
    <rect y="770" width="600" height="130" fill="#1b1842" opacity=".5"/>
    ${kid(130, 690, 0.85, "#3a5bd9", `<path d="M-34-36H34L28-20H-28Z" fill="#1b1842"/><rect x="-38" y="-46" width="76" height="14" rx="7" fill="#1b1842"/><circle cy="-40" r="6" fill="#f5c451"/>`)}`,
  ),

  docteur: frame(
    "#fde8ec",
    "#f4a6b4",
    `${stars([[90, 120, 1, 0.9], [520, 140], [480, 300, 0.7, 0.7]])}
    <g transform="translate(300 470)">
      <circle cx="-95" cy="-150" r="52" fill="#c8906a"/><circle cx="95" cy="-150" r="52" fill="#c8906a"/><circle cx="-95" cy="-150" r="26" fill="#e8b48c"/><circle cx="95" cy="-150" r="26" fill="#e8b48c"/>
      <circle cy="-60" r="120" fill="#c8906a"/><ellipse cy="150" rx="150" ry="140" fill="#c8906a"/><ellipse cy="160" rx="90" ry="90" fill="#e8b48c"/>
      <ellipse cy="-20" rx="52" ry="40" fill="#e8b48c"/><ellipse cy="-36" rx="18" ry="13" fill="#5a3b2e"/><path d="M-14-8Q0 6 14-8" stroke="#5a3b2e" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="-45" cy="-85" r="11" fill="#2a2463"/><circle cx="45" cy="-85" r="11" fill="#2a2463"/>
      <g transform="rotate(-18)"><rect x="-70" y="90" width="140" height="34" rx="10" fill="#fff"/><path d="M-12 107h24M0 95v24" stroke="#f26f4f" stroke-width="7"/></g>
    </g>
    <path d="M160 360C120 430 150 520 230 520" stroke="#2a2463" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="160" cy="352" r="14" fill="#2a2463"/><circle cx="236" cy="522" r="22" fill="#6556c4" stroke="#2a2463" stroke-width="6"/>
    <path d="${HEART}" transform="translate(470 680) scale(.7)" fill="#f26f4f"/>`,
  ),

  pilote: frame(
    "#bfe6ff",
    "#ffd7b5",
    `${cloud(70, 200)}${cloud(400, 300, 0.9)}${cloud(220, 540, 0.7, 0.8)}
    <g transform="translate(300 360) rotate(-10)">
      <ellipse rx="150" ry="44" fill="#f26f4f"/><path d="M-30-10L-80-120H-30L40-10Z" fill="#dd573a"/><path d="M-30 10L-80 120H-30L40 10Z" fill="#dd573a"/>
      <path d="M-130-6L-170-70H-140L-100-6Z" fill="#dd573a"/><circle cx="60" cy="-8" r="22" fill="#bfe6ff" stroke="#fff" stroke-width="6"/>
      <circle cx="152" r="10" fill="#2a2463"/><rect x="150" y="-46" width="8" height="92" rx="4" fill="#2a2463" opacity=".6"/>
    </g>
    <path d="M0 760Q150 700 300 740T600 720V900H0Z" fill="#8fb7a8"/><path d="M0 820Q200 780 380 815T600 800V900H0Z" fill="#6c9c8b"/>
    <g fill="#5c8f5a"><circle cx="90" cy="740" r="28"/><circle cx="140" cy="755" r="22"/><circle cx="500" cy="735" r="26"/></g>
    <g transform="translate(330 700)"><rect x="-40" y="0" width="80" height="60" fill="#fff"/><path d="M-40 0A40 40 0 0 1 40 0Z" fill="#fff"/><rect x="-12" y="24" width="24" height="36" rx="12" fill="#3a5bd9"/></g>`,
  ),

  dinosaure: frame(
    "#e8f6d4",
    "#9ad07f",
    `<circle cx="470" cy="160" r="62" fill="#f5c451"/>${cloud(80, 160, 0.9)}
    <g fill="#3f9a62"><ellipse cx="40" cy="300" rx="34" ry="120" transform="rotate(-20 40 300)"/><ellipse cx="570" cy="380" rx="32" ry="110" transform="rotate(25 570 380)"/></g>
    <path d="M0 720Q300 660 600 720V900H0Z" fill="#5bb67a"/>
    <g transform="translate(280 570)">
      <path d="M-160 60Q-250 40-280 -10Q-220 30-150 20Z" fill="#6cc070"/>
      <ellipse rx="170" ry="110" fill="#6cc070"/><ellipse cy="40" rx="110" ry="60" fill="#c9f0b0"/>
      <path d="M90-60Q140-200 150-260Q160-300 200-300Q250-300 250-260Q250-230 200-220Q180-160 170-60Z" fill="#6cc070"/>
      <circle cx="215" cy="-268" r="9" fill="#2a2463"/><path d="M228-240Q240-234 246-244" stroke="#2a2463" stroke-width="5" fill="none" stroke-linecap="round"/>
      <g fill="#f26f4f">${[[-100, -100], [-50, -118], [0, -122], [50, -112], [100, -88]].map(([x, y]) => `<path d="M${x - 18} ${y + 14}L${x} ${y - 22}L${x + 18} ${y + 14}Z"/>`).join("")}</g>
      <rect x="-110" y="80" width="40" height="70" rx="18" fill="#5ab05e"/><rect x="60" y="80" width="40" height="70" rx="18" fill="#5ab05e"/>
    </g>
    <path d="M60 820L90 770L120 815L150 765L180 820Z" fill="#fff8ee"/><ellipse cx="120" cy="830" rx="70" ry="22" fill="#fff8ee"/>`,
  ),

  pirates: frame(
    "#cfeefe",
    "#2a6fb0",
    `<circle cx="460" cy="170" r="66" fill="#f5c451"/>${cloud(70, 170, 0.8)}
    <g transform="translate(290 520)">
      <path d="M-170 40H170L130 130H-130Z" fill="#8a5a3c"/><rect x="-170" y="30" width="340" height="16" fill="#5a3b2e"/>
      <rect x="-6" y="-260" width="12" height="300" fill="#5a3b2e"/><path d="M10-250Q120-170 10-40Z" fill="#fff8ee"/><path d="M-10-230Q-110-160-10-60Z" fill="#fff"/>
      <path d="M6-260H70L58-244 70-228H6Z" fill="#f26f4f"/>
      <g fill="#f5c451"><circle cx="-100" cy="80" r="10"/><circle cx="-50" cy="80" r="10"/><circle cx="0" cy="80" r="10"/><circle cx="50" cy="80" r="10"/><circle cx="100" cy="80" r="10"/></g>
    </g>
    <path d="M0 660Q75 630 150 660T300 660T450 660T600 660V900H0Z" fill="#1c4f9e"/><path d="M0 720Q75 690 150 720T300 720T450 720T600 720V900H0Z" fill="#2a6fb0" opacity=".9"/>
    <g transform="translate(470 800)"><path d="M-80 30Q0-30 80 30Z" fill="#f3d9a4"/><rect x="-28" y="-20" width="56" height="34" rx="6" fill="#8a5a3c"/><rect x="-28" y="-20" width="56" height="10" fill="#f5c451"/></g>`,
  ),

  "super-heros": frame(
    "#e6e3f8",
    "#6556c4",
    `${stars([[80, 120], [520, 100, 1.2], [300, 80, 0.7, 0.7], [470, 300, 0.8, 0.8], [120, 330, 0.7, 0.6]])}
    <g fill="#2a2463" opacity=".5"><rect x="20" y="560" width="100" height="340"/><rect x="130" y="500" width="80" height="400"/><rect x="220" y="590" width="110" height="310"/><rect x="340" y="520" width="90" height="380"/><rect x="440" y="580" width="140" height="320"/></g>
    <g fill="#f5c451" opacity=".75">${windows([[40, 600], [80, 650], [150, 540], [180, 620], [240, 630], [280, 690], [360, 560], [390, 640], [470, 620], [530, 680]], 16, 22)}</g>
    <g transform="translate(300 380) rotate(-18)">
      <path d="M-20-10Q-200 20-230 110Q-130 60-30 40Z" fill="#f26f4f"/>
      <rect x="-26" y="-20" width="52" height="90" rx="22" fill="#3a5bd9"/><path d="${STAR}" transform="translate(0 20) scale(1.3)" fill="#f5c451"/>
      <rect x="-20" y="60" width="16" height="50" rx="8" fill="#2a2463"/><rect x="4" y="60" width="16" height="50" rx="8" fill="#2a2463"/>
      <rect x="20" y="-14" width="70" height="16" rx="8" fill="#3a5bd9" transform="rotate(-30 20 -14)"/>
      <circle cy="-50" r="30" fill="#e8b48c"/><path d="M-30-56C-28-88 28-88 30-56C18-72-18-72-30-56Z" fill="#5a3b2e"/><rect x="-24" y="-58" width="48" height="12" rx="6" fill="#f26f4f"/>
    </g>`,
  ),

  foot: frame(
    "#d9f5e1",
    "#2e9e5b",
    `${stars([[90, 120, 1, 0.9], [510, 110], [300, 70, 0.7, 0.7]])}
    <path d="M0 560H600V900H0Z" fill="#3fae68"/>
    <g fill="#36a15e">${[0, 120, 240, 360, 480].map((x) => `<rect x="${x}" y="560" width="60" height="340"/>`).join("")}</g>
    <path d="M0 560H600" stroke="#fff" stroke-width="6"/>
    <g transform="translate(300 600)" fill="none" stroke="#fff" stroke-width="6"><ellipse rx="150" ry="40"/></g>
    <g transform="translate(150 330)" stroke="#fff" stroke-width="2" opacity=".6">${[40, 80, 120, 160, 200, 240, 280].map((x) => `<path d="M${x} 0V200"/>`).join("")}${[40, 80, 120, 160].map((y) => `<path d="M0 ${y}H300"/>`).join("")}</g>
    <g transform="translate(150 330)" fill="none" stroke="#fff" stroke-width="8"><path d="M0 230V0H300V230"/></g>
    <g transform="translate(330 700)"><circle r="70" fill="#fff"/><path d="M0-30L28-10 18 24H-18L-28-10Z" fill="#2a2463"/><path d="M0-70V-30M28-10L66-22M18 24L40 58M-18 24L-40 58M-28-10L-66-22" stroke="#2a2463" stroke-width="6"/></g>
    <g transform="translate(470 220)"><path d="M-40-50H40V-10Q40 40 0 50Q-40 40-40-10Z" fill="#f5c451"/><rect x="-10" y="48" width="20" height="30" fill="#f5c451"/><rect x="-34" y="76" width="68" height="16" rx="4" fill="#e0a92f"/></g>`,
  ),

  bebe: frame(
    "#fff0e0",
    "#f6b38f",
    `${stars([[90, 120, 1, 0.9], [510, 140], [300, 70, 0.7, 0.7]])}
    <g stroke="#2a2463" stroke-width="3"><path d="M300 100V170M220 170H380M220 170V230M300 170V250M380 170V220"/></g>
    <circle cx="220" cy="244" r="16" fill="#f5c451"/><path d="${STAR}" transform="translate(300 264) scale(1.6)" fill="#f26f4f"/><path d="${HEART}" transform="translate(380 228) scale(.22)" fill="#e888a0"/>
    <g transform="translate(300 540)">
      <path d="M-200-40Q0 260 200-40Z" fill="#fff8ee"/><path d="M-200-40Q0 200 200-40" fill="none" stroke="#e8a96b" stroke-width="10"/>
      <circle cx="-40" cy="10" r="46" fill="#f4cfae"/><path d="M-80 10Q-40-60 0 10" fill="#cbc5ef"/><path d="M-56 20Q-50 14-44 20M-36 20Q-30 14-24 20" stroke="#2a2463" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M-10 0Q60-40 150-10Q160 60 60 80Q10 80-10 50Z" fill="#cbc5ef"/>
      <path d="M-170 140L-200 230M170 140L200 230" stroke="#e8a96b" stroke-width="14" stroke-linecap="round"/>
    </g>
    <path d="${HEART}" transform="translate(140 790) scale(.45)" fill="#f26f4f"/><path d="${HEART}" transform="translate(470 780) scale(.35)" fill="#e888a0"/>`,
  ),

  famille: frame(
    "#fdf0dc",
    "#e8a96b",
    `<circle cx="480" cy="170" r="62" fill="#f5c451"/>${cloud(70, 170, 0.85)}
    <g transform="translate(140 330)"><rect width="320" height="240" fill="#fff"/><path d="M-20 0L160-110 340 0Z" fill="#e8a96b"/>
      <rect x="40" y="60" width="60" height="70" fill="#bfe6ff"/><rect x="24" y="60" width="16" height="70" fill="#3a5bd9"/><rect x="100" y="60" width="16" height="70" fill="#3a5bd9"/>
      <rect x="220" y="60" width="60" height="70" fill="#bfe6ff"/><rect x="204" y="60" width="16" height="70" fill="#3a5bd9"/><rect x="280" y="60" width="16" height="70" fill="#3a5bd9"/>
      <path d="M130 240V160A30 30 0 0 1 190 160V240Z" fill="#3a5bd9"/></g>
    <g><rect x="500" y="460" width="20" height="150" fill="#8a5a3c"/><circle cx="510" cy="430" r="60" fill="#8aa35a"/><circle cx="480" cy="460" r="36" fill="#7a944e"/></g>
    <path d="M0 640Q300 600 600 640V900H0Z" fill="#c98a52"/>
    ${kid(190, 690, 1.05, "#2a2463", `<path d="M-30-30C-30-50 30-50 30-30" stroke="#cfcfcf" stroke-width="10" fill="none"/>`)}${kid(410, 690, 1.05, "#f26f4f", `<path d="M-32-24C-36 10-22 22-22 22M32-24C36 10 22 22 22 22" stroke="#cfcfcf" stroke-width="10" fill="none"/>`)}${kid(300, 740, 0.7, "#f5c451")}
    <path d="M222 730H270M330 730H378" stroke="#e8b48c" stroke-width="12" stroke-linecap="round"/>`,
  ),

  mariage: frame(
    "#fff3e8",
    "#f5c451",
    `${stars([[100, 130, 1, 0.9], [500, 120], [300, 80, 0.7, 0.7], [470, 660, 0.8, 0.8], [120, 660, 0.7, 0.7]])}
    <path d="M110 780V400A190 190 0 0 1 490 400V780" fill="none" stroke="#fff" stroke-width="26" opacity=".9"/>
    <g>${[[110, 540], [110, 460], [130, 380], [180, 310], [250, 270], [350, 270], [420, 310], [470, 380], [490, 460], [490, 540]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff"/><circle cx="${x}" cy="${y}" r="6" fill="#f5c451"/>`).join("")}</g>
    <g fill="none" stroke-width="22"><circle cx="255" cy="530" r="80" stroke="#e0a92f"/><circle cx="345" cy="530" r="80" stroke="#f5c451"/></g>
    <path d="${STAR}" transform="translate(300 430) scale(2.2)" fill="#fff"/>
    <path d="${HEART}" transform="translate(300 740) scale(.5)" fill="#f26f4f"/>`,
  ),

  "bientot-trois": frame(
    "#fdf0f5",
    "#cbc5ef",
    `${stars([[90, 130, 1, 0.9], [510, 110], [300, 80, 0.7, 0.7], [480, 300, 0.8, 0.8]])}
    <circle cx="300" cy="400" r="150" fill="#fff" opacity=".5"/>
    <path d="${HEART}" transform="translate(225 420) scale(1.2) rotate(-12)" fill="#f26f4f"/>
    <path d="${HEART}" transform="translate(375 420) scale(1.2) rotate(12)" fill="#6556c4"/>
    <path d="${HEART}" transform="translate(300 560) scale(.6)" fill="#f5c451"/>
    <g transform="translate(250 770)" fill="#fff"><ellipse rx="22" ry="34"/><circle cx="-10" cy="-44" r="7"/><circle cx="4" cy="-48" r="7"/><circle cx="17" cy="-44" r="6"/></g>
    <g transform="translate(340 800)" fill="#fff"><ellipse rx="22" ry="34"/><circle cx="-10" cy="-44" r="7"/><circle cx="4" cy="-48" r="7"/><circle cx="17" cy="-44" r="6"/></g>`,
  ),
};

for (const [name, svg] of Object.entries(covers)) fs.writeFileSync(`public/covers/${name}.svg`, svg.replace(/\n\s+/g, "\n"));
console.log("ok", Object.keys(covers).join(", "));
