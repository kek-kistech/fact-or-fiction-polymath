// Renders minimal illustrated card art for facts that have no suitable licensed photo.
// Every drawing is original, so these images need no attribution.
// Usage: node scripts/card-art.mjs [id ...]   (needs Playwright + Chromium and ImageMagick)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // global install is fine
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PAL = {
  Science: ["#0c4a6e", "#38bdf8"], History: ["#78350f", "#fbbf24"], Mathematics: ["#3b0764", "#a78bfa"],
  Geography: ["#064e3b", "#34d399"], Literature: ["#4c0519", "#fb7185"], Technology: ["#083344", "#22d3ee"],
  Philosophy: ["#2e1065", "#c084fc"], Economics: ["#14532d", "#a3e635"], "Art History": ["#500724", "#f472b6"],
  Psychology: ["#1e1b4b", "#818cf8"],
};
const W = "#f5ecd9"; // cream ink
const s = (o = {}) => `fill="none" stroke="${o.c ?? W}" stroke-width="${o.w ?? 6}" stroke-linecap="round" stroke-linejoin="round"`;

// Each drawing lives in a 960x720 frame, centred around (480, 360).
const ART = {
  "sci-008": ["Science", (a) => `
    <path d="M60 420 Q 240 400 480 420 T 900 420" ${s({ c: a, w: 5 })}/>
    <rect x="60" y="420" width="840" height="240" fill="${a}" opacity=".12"/>
    ${[1, 2, 3].map((i) => `<path d="M ${260 - i * 40} ${330 - i * 40} A ${60 + i * 50} ${60 + i * 50} 0 0 1 ${260 - i * 40} ${330 + i * 40}" ${s({ w: 5 })} opacity="${1 - i * 0.22}" transform="rotate(180 260 330)"/>`).join("")}
    <circle cx="260" cy="330" r="22" fill="${W}"/>
    ${[1, 2, 3, 4, 5].map((i) => `<path d="M ${300 + i * 70} ${520 - 60} A 60 ${55 + i * 6} 0 0 1 ${300 + i * 70} ${520 + 60}" ${s({ c: a, w: 5 })} opacity="${1 - i * 0.14}"/>`).join("")}
    ${[[620, 600, 8], [700, 560, 5], [560, 630, 6], [760, 620, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${s({ w: 3 })}/>`).join("")}`],
  "his-013": ["History", (a) => `
    <ellipse cx="480" cy="560" rx="230" ry="26" fill="#000" opacity=".35"/>
    <path d="M300 300 Q 480 250 660 300 L 640 330 Q 480 290 320 330 Z" fill="${a}"/>
    <path d="M340 330 L 360 470 M620 330 L 600 470" ${s({ c: a, w: 18 })}/>
    <path d="M420 320 L 430 470 M540 320 L 530 470 M480 315 L 480 470" ${s({ c: a, w: 12 })}/>
    <path d="M290 470 L 670 470 L 650 520 L 310 520 Z" fill="${a}"/>
    ${[350, 420, 480, 540, 610].map((x) => `<circle cx="${x}" cy="555" r="12" fill="${a}"/><path d="M${x} 520 L ${x} 543" ${s({ c: a, w: 4 })}/>`).join("")}
    <path d="M300 300 Q 480 250 660 300" ${s({ c: "#fff7d6", w: 3 })} opacity=".7"/>`],
  "mat-003": ["Mathematics", (a) => `
    <circle cx="480" cy="350" r="190" ${s({ c: a, w: 4 })} stroke-dasharray="4 18"/>
    <text x="480" y="440" text-anchor="middle" font-family="Fraunces, serif" font-size="280" font-weight="600" fill="${W}">1</text>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const t = (i / 8) * Math.PI * 2; return `<circle cx="${480 + 250 * Math.cos(t)}" cy="${350 + 250 * Math.sin(t)}" r="${i % 2 ? 6 : 10}" fill="${a}" opacity=".8"/>`; }).join("")}`],
  "mat-004": ["Mathematics", (a) => `
    <path d="M120 600 L 480 330 L 840 600" ${s({ c: a, w: 3 })} opacity=".5"/>
    ${Array.from({ length: 14 }, (_, i) => { const t = Math.pow(0.78, i); const y = 330 + 270 * t; const w = 300 * t; return `<rect x="${480 - w / 2}" y="${y - 18 * t}" width="${w}" height="${30 * t}" rx="${6 * t}" fill="${W}" opacity="${0.25 + 0.75 * t}"/>`; }).join("")}
    <circle cx="480" cy="320" r="40" fill="${a}" opacity=".35"/><circle cx="480" cy="320" r="12" fill="#fff"/>
    <text x="480" y="210" text-anchor="middle" font-family="Fraunces, serif" font-size="120" fill="${a}">∞</text>`],
  "mat-005": ["Mathematics", (a) => `
    <text x="330" y="400" text-anchor="middle" font-family="Fraunces, serif" font-size="130" fill="${W}">0.999…</text>
    <text x="560" y="400" text-anchor="middle" font-family="Fraunces, serif" font-size="110" fill="${a}">≟</text>
    <text x="720" y="400" text-anchor="middle" font-family="Fraunces, serif" font-size="150" font-weight="600" fill="${W}">1</text>
    <path d="M150 480 L 810 480" ${s({ c: a, w: 3 })} opacity=".5"/>
    ${Array.from({ length: 9 }, (_, i) => `<path d="M${810 - 330 * Math.pow(0.5, i)} 465 L ${810 - 330 * Math.pow(0.5, i)} 495" ${s({ w: 3 })} opacity="${1 - i * 0.09}"/>`).join("")}`],
  "mat-011": ["Mathematics", (a) => `
    <rect x="330" y="200" width="300" height="300" ${s({ w: 6 })}/>
    <path d="M330 500 L 630 200" ${s({ c: a, w: 9 })}/>
    <path d="M330 470 L 360 470 L 360 500" ${s({ w: 3 })}/>
    <text x="300" y="370" text-anchor="end" font-family="Fraunces, serif" font-size="60" fill="${W}" opacity=".8">1</text>
    <text x="480" y="560" text-anchor="middle" font-family="Fraunces, serif" font-size="60" fill="${W}" opacity=".8">1</text>
    <text x="520" y="330" font-family="Fraunces, serif" font-size="80" fill="${a}">√2</text>`],
  "geo-003": ["Geography", (a) => `
    <circle cx="640" cy="250" r="70" fill="#fcd34d" opacity=".9"/><circle cx="640" cy="250" r="120" fill="#fcd34d" opacity=".12"/>
    <path d="M0 480 Q 200 360 420 470 T 960 450 L 960 720 L 0 720 Z" fill="#d6a35c" opacity=".85"/>
    <path d="M0 560 Q 260 450 520 560 T 960 540 L 960 720 L 0 720 Z" fill="#b7793a"/>
    <path d="M0 640 Q 300 560 620 650 T 960 630 L 960 720 L 0 720 Z" fill="#8a5426"/>
    <path d="M420 470 Q 470 500 520 560" ${s({ c: "#f4cf8a", w: 3 })} opacity=".6"/>`],
  "geo-007": ["Geography", (a) => `
    <path d="M0 470 Q 200 440 420 460 T 960 450 L 960 720 L 0 720 Z" fill="${a}" opacity=".25"/>
    ${[500, 540, 580, 620].map((y, i) => `<path d="M${120 + i * 40} ${y} q 40 -14 80 0 t 80 0 t 80 0" ${s({ c: a, w: 4 })} opacity="${0.8 - i * 0.15}"/>`).join("")}
    <path d="M560 470 L 900 470 L 900 420 L 560 420 Z" fill="${W}" opacity=".9"/>
    ${[600, 660, 720, 780, 840].map((x) => `<rect x="${x}" y="430" width="30" height="30" fill="#0b3b2e"/>`).join("")}
    <path d="M0 470 L 120 300 L 230 400 L 340 330 L 470 470 Z" fill="#0b3b2e"/>
    <path d="M900 420 L 960 380 L 960 470 L 900 470 Z" fill="#0b3b2e"/>`],
  "geo-009": ["Geography", (a) => `
    <path d="M90 580 L 380 300 L 560 290 L 870 580 Z" fill="#163d31"/>
    <path d="M380 300 L 560 290 L 600 330 L 560 320 L 520 345 L 470 318 L 420 340 L 350 330 Z" fill="${W}"/>
    <path d="M0 600 Q 480 540 960 600 L 960 720 L 0 720 Z" fill="#0b2a22"/>
    ${[[160, 610], [230, 600], [700, 605], [780, 615]].map(([x, y]) => `<path d="M${x} ${y} l -18 0 l 18 -60 l 18 60 Z" fill="#0f3b2c"/>`).join("")}
    <circle cx="760" cy="180" r="40" fill="${a}" opacity=".5"/>`],
  "geo-011": ["Geography", (a) => `
    <circle cx="480" cy="360" r="250" ${s({ c: a, w: 2 })} opacity=".35"/>
    <path d="M480 90 L 480 630 M210 360 L 750 360" ${s({ c: a, w: 2 })} opacity=".35"/>
    <path d="M480 120 L 500 360 L 480 600 L 460 360 Z" fill="${W}" opacity=".85"/>
    <path d="M240 260 q 40 -60 110 -40 q 50 30 30 90 q -40 50 -100 30 q -50 -30 -40 -80 Z" fill="#9ca3af"/>
    <path d="M590 430 q 50 -40 110 -10 q 40 30 10 70 q -50 30 -100 10 q -40 -30 -20 -70 Z" fill="#9ca3af"/>
    <text x="300" y="400" text-anchor="middle" font-family="Fraunces, serif" font-size="56" fill="${W}" opacity=".7">?</text>
    <text x="660" y="560" text-anchor="middle" font-family="Fraunces, serif" font-size="56" fill="${W}" opacity=".7">?</text>`],
  "geo-015": ["Geography", (a) => `
    <path d="M330 520 L 330 400 Q 330 250 480 220 Q 630 250 630 400 L 630 520 Z" fill="${W}" opacity=".92"/>
    <rect x="465" y="160" width="30" height="60" fill="${W}"/><path d="M480 120 L 480 165 M466 138 L 494 138" ${s({ w: 6 })}/>
    ${[360, 410, 460, 510, 560].map((x) => `<rect x="${x + 6}" y="410" width="20" height="60" rx="10" fill="#064e3b"/>`).join("")}
    <path d="M180 520 L 780 520 L 780 560 L 180 560 Z" fill="${W}" opacity=".75"/>
    ${Array.from({ length: 13 }, (_, i) => `<rect x="${200 + i * 45}" y="560" width="16" height="70" fill="${W}" opacity=".55"/>`).join("")}`],
  "geo-016": ["Geography", (a) => {
    const cols = ["#ef4444", "#facc15", "#22c55e", "#3b82f6", "#f97316", "#e5e7eb", "#a855f7"];
    return Array.from({ length: 27 }, (_, i) => { const r = Math.floor(i / 9), c = i % 9; const x = 150 + c * 80 + (r % 2) * 30, y = 230 + r * 120; const f = cols[(i * 5) % 7], g = cols[(i * 3 + 2) % 7]; return `<path d="M${x} ${y + 90} L ${x} ${y}" ${s({ w: 4 })}/><rect x="${x}" y="${y}" width="50" height="16" fill="${f}"/><rect x="${x}" y="${y + 16}" width="50" height="16" fill="${g}"/>`; }).join("") + `<path d="M100 600 Q 480 560 860 600" ${s({ c: a, w: 4 })}/>`;
  }],
  "lit-004": ["Literature", (a) => `
    <path d="M480 140 L 560 320 L 520 520 L 480 560 L 440 520 L 400 320 Z" fill="${W}"/>
    <path d="M480 300 L 480 545" ${s({ c: "#4c0519", w: 6 })}/><circle cx="480" cy="300" r="14" fill="#4c0519"/>
    <path d="M400 320 L 560 320" ${s({ c: "#4c0519", w: 4 })} opacity=".6"/>
    <path d="M480 575 Q 470 610 430 640 Q 360 660 300 640" ${s({ c: a, w: 7 })}/>
    <circle cx="300" cy="640" r="8" fill="${a}"/>`],
  "lit-007": ["Literature", (a) => `
    <path d="M410 170 L 550 170 L 540 210 Q 640 250 640 380 Q 640 520 540 580 L 560 610 L 400 610 L 420 580 Q 320 520 320 380 Q 320 250 420 210 Z" fill="#c2410c"/>
    <path d="M420 210 Q 340 200 330 280 M540 210 Q 620 200 630 280" ${s({ c: "#c2410c", w: 14 })}/>
    <rect x="332" y="330" width="296" height="80" fill="#111"/>
    ${Array.from({ length: 7 }, (_, i) => `<path d="M${345 + i * 40} 395 l 0 -50 l 30 0 l 0 30 l -15 0 l 0 -15" ${s({ c: "#c2410c", w: 4 })}/>`).join("")}
    <path d="M335 460 L 625 460 M345 300 L 615 300" ${s({ c: "#111", w: 6 })}/>`],
  "lit-009": ["Literature", (a) => `
    <ellipse cx="480" cy="420" rx="290" ry="110" fill="${W}"/><ellipse cx="480" cy="410" rx="220" ry="80" fill="#e7dcc5"/>
    <path d="M360 400 q 30 -60 110 -40 q 70 -30 120 20 q 30 50 -40 70 q -80 30 -160 0 q -60 -20 -30 -50 Z" fill="#ecfccb"/>
    <ellipse cx="480" cy="395" rx="52" ry="36" fill="#65a30d"/><ellipse cx="465" cy="385" rx="14" ry="9" fill="#bef264" opacity=".8"/>
    <path d="M760 300 L 860 200" ${s({ w: 10 })}/><path d="M845 215 l 30 -30" ${s({ w: 4 })}/>`],
  "tec-004": ["Technology", (a) => `
    ${[1, 2, 3].map((i) => `<path d="M ${480 - i * 95} ${470 - i * 95} A ${i * 135} ${i * 135} 0 0 1 ${480 + i * 95} ${470 - i * 95}" ${s({ c: i === 3 ? W : a, w: 30 })} opacity="${1 - (i - 1) * 0.15}"/>`).join("")}
    <circle cx="480" cy="480" r="32" fill="${W}"/>`],
  "tec-009": ["Technology", (a) => `
    <text x="440" y="480" text-anchor="middle" font-family="Fraunces, serif" font-size="360" fill="${W}">@</text>
    <path d="M700 520 Q 760 330 860 200 Q 820 330 720 520 Z" fill="${a}" opacity=".85"/>
    <path d="M700 520 L 680 580" ${s({ c: a, w: 4 })}/>`],
  "tec-011": ["Technology", (a) => `
    <rect x="220" y="170" width="520" height="380" rx="24" fill="#05141c" stroke="${a}" stroke-width="4"/>
    <circle cx="260" cy="205" r="9" fill="#ef4444"/><circle cx="290" cy="205" r="9" fill="#facc15"/><circle cx="320" cy="205" r="9" fill="#22c55e"/>
    ${[[260, 270, 160, a], [440, 270, 120, W], [300, 320, 220, W], [300, 370, 140, "#facc15"], [460, 370, 110, W], [300, 420, 260, W], [260, 470, 90, a]].map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="18" rx="9" fill="${c}" opacity=".85"/>`).join("")}`],
  "tec-013": ["Technology", (a) => `
    <rect x="230" y="250" width="500" height="200" rx="16" fill="${W}"/>
    <rect x="280" y="315" width="70" height="70" rx="8" fill="#fff" stroke="#9ca3af" stroke-width="4"/>
    <path d="M295 350 L 315 372 L 340 326" ${s({ c: "#16a34a", w: 9 })}/>
    <rect x="380" y="335" width="200" height="16" rx="8" fill="#9ca3af"/><rect x="380" y="365" width="130" height="12" rx="6" fill="#d1d5db"/>
    <path d="M630 300 L 690 300 L 690 360 L 630 360 Z M645 320 h 6 M669 320 h 6 M648 342 h 24" ${s({ c: "#6b7280", w: 4 })}/>
    <path d="M660 300 L 660 285" ${s({ c: "#6b7280", w: 4 })}/><circle cx="660" cy="281" r="5" fill="#6b7280"/>`],
  "tec-015": ["Technology", (a) => {
    const n = [[250, 240], [380, 200], [330, 360], [200, 420], [470, 300], [420, 470], [560, 220], [290, 540]];
    const e = [[0, 1], [0, 2], [1, 4], [2, 3], [2, 4], [4, 5], [3, 7], [5, 7], [1, 6], [4, 6], [2, 5]];
    return e.map(([i, j]) => `<path d="M${n[i][0]} ${n[i][1]} L ${n[j][0]} ${n[j][1]}" ${s({ c: a, w: 3 })} opacity=".6"/>`).join("") + n.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="${W}"/>`).join("") +
      `<circle cx="600" cy="380" r="120" ${s({ w: 16 })}/><circle cx="600" cy="380" r="110" fill="${a}" opacity=".12"/><path d="M690 470 L 800 580" ${s({ w: 30 })}/>`;
  }],
  "phi-005": ["Philosophy", (a) => `
    <path d="M200 360 L 420 360" ${s({ w: 8 })}/>
    <path d="M420 360 Q 520 360 560 240 L 780 240 M420 360 Q 540 400 600 330 Q 660 260 700 380 Q 740 480 780 470 M420 360 Q 520 460 560 520 L 780 560" ${s({ c: a, w: 5 })} opacity=".55"/>
    <path d="M420 360 L 780 360" ${s({ w: 8 })}/>
    <path d="M170 420 L 330 420 L 340 470 L 170 470 Z" fill="${W}" opacity=".9" transform="rotate(-10 250 445)"/>
    <path d="M190 430 L 320 430" ${s({ c: "#2e1065", w: 3 })} transform="rotate(-10 250 445)"/>`],
  "phi-006": ["Philosophy", (a) => `
    <path d="M80 620 L 420 420 L 860 380 M420 420 L 860 600" ${s({ w: 10 })}/>
    <path d="M100 640 L 430 440 L 860 400 M430 440 L 860 620" ${s({ w: 4 })} opacity=".5"/>
    <rect x="150" y="470" width="150" height="90" rx="12" fill="${a}" transform="rotate(-30 225 515)"/>
    <circle cx="190" cy="580" r="14" fill="${W}"/><circle cx="270" cy="535" r="14" fill="${W}"/>
    <path d="M430 520 L 470 450" ${s({ w: 8 })}/><circle cx="474" cy="444" r="14" fill="${a}"/>
    <path d="M410 520 L 450 520" ${s({ w: 8 })}/>`],
  "phi-008": ["Philosophy", (a) => Array.from({ length: 8 }, (_, i) => {
    const t = (i / 8) * Math.PI * 2 - Math.PI / 2, x = 480 + 190 * Math.cos(t), y = 360 + 190 * Math.sin(t);
    const t2 = ((i + 1) / 8) * Math.PI * 2 - Math.PI / 2, x2 = 480 + 190 * Math.cos(t2), y2 = 360 + 190 * Math.sin(t2);
    const c = i % 2 ? a : W;
    return `<path d="M${x} ${y} Q ${(x + x2) / 2 + (480 - (x + x2) / 2) * 0.1} ${(y + y2) / 2 + (360 - (y + y2) / 2) * 0.1} ${x2} ${y2}" ${s({ c: W, w: 6 })} opacity=".6"/><circle cx="${480 + 245 * Math.cos(t)}" cy="${360 + 245 * Math.sin(t)}" r="30" fill="${c}"/><circle cx="${x}" cy="${y}" r="20" fill="${c}"/>`;
  }).join("") + `<circle cx="480" cy="360" r="50" fill="${a}" opacity=".25"/>`],
  "phi-011": ["Philosophy", (a) => `
    ${[0, 1, 2].map((i) => `<path d="M0 ${520 + i * 50} q 80 -30 160 0 t 160 0 t 160 0 t 160 0 t 160 0 t 160 0" ${s({ c: a, w: 4 })} opacity="${0.7 - i * 0.2}"/>`).join("")}
    <path d="M200 470 Q 300 300 520 320 Q 700 330 760 420 Q 800 380 860 360 Q 830 420 850 480 Q 790 460 750 470 Q 600 520 420 500 Q 280 495 200 470 Z" fill="${W}" opacity=".9"/>
    <circle cx="300" cy="420" r="9" fill="#2e1065"/>
    <path d="M230 455 Q 330 470 420 455" ${s({ c: "#2e1065", w: 4 })}/>`],
  "eco-004": ["Economics", (a) => `
    <rect x="300" y="160" width="300" height="420" rx="8" fill="#e9dcc0"/>
    <rect x="325" y="185" width="250" height="370" ${s({ c: "#7c5a2b", w: 4 })}/>
    ${[230, 280, 330].map((y) => `<path d="M360 ${y} L 540 ${y}" ${s({ c: "#7c5a2b", w: 6 })} opacity=".7"/>`).join("")}
    <rect x="390" y="380" width="120" height="120" rx="6" fill="#b91c1c" opacity=".85"/>
    <circle cx="680" cy="470" r="80" fill="#b08d57"/><rect x="660" y="450" width="40" height="40" fill="#14532d"/>
    <circle cx="680" cy="470" r="80" ${s({ c: "#7c5a2b", w: 4 })}/>`],
  "eco-008": ["Economics", (a) => `
    <path d="M250 560 L 700 560 L 720 520 L 230 520 Z" fill="#3f6212"/>
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${330 + (i % 3) * 4}" y="${500 - i * 26}" width="300" height="22" rx="3" fill="${i % 2 ? "#a3e635" : "#d9f99d"}" stroke="#14532d" stroke-width="2"/>`).join("")}
    <circle cx="300" cy="600" r="34" ${s({ w: 8 })}/><path d="M700 540 L 800 600" ${s({ w: 10 })}/>`],
  "eco-011": ["Economics", (a) => `
    <g transform="translate(480 380) rotate(0) scale(1 .55) rotate(45)">
      <rect x="-240" y="-240" width="480" height="480" fill="${W}" />
      <rect x="-170" y="-170" width="340" height="340" fill="#14532d"/>
      ${Array.from({ length: 6 }, (_, i) => `<path d="M${-170 + (i + 1) * 340 / 7 * 1} -240 L ${-170 + (i + 1) * 340 / 7} -170 M${-170 + (i + 1) * 340 / 7} 170 L ${-170 + (i + 1) * 340 / 7} 240 M -240 ${-170 + (i + 1) * 340 / 7} L -170 ${-170 + (i + 1) * 340 / 7} M 170 ${-170 + (i + 1) * 340 / 7} L 240 ${-170 + (i + 1) * 340 / 7}" stroke="#14532d" stroke-width="4"/>`).join("")}
    </g>
    <rect x="420" y="330" width="60" height="60" rx="10" fill="#fff" transform="rotate(-15 450 360)"/><circle cx="440" cy="350" r="6" fill="#111"/><circle cx="462" cy="372" r="6" fill="#111"/>
    <path d="M520 380 L 550 355 L 580 380 L 580 410 L 520 410 Z" fill="#ef4444"/>`],
  "eco-013": ["Economics", (a) => `
    <path d="M200 520 Q 340 470 480 520 Q 620 470 760 520 L 760 560 Q 620 510 480 560 Q 340 510 200 560 Z" fill="${W}"/>
    ${[0, 1, 2, 3].map((i) => `<path d="M${240} ${505 - i * 0} L 440 ${520 - 6}" ${s({ c: "#9ca3af", w: 2 })} opacity="0"/>`).join("")}
    <path d="M480 520 L 480 560" ${s({ c: "#9ca3af", w: 3 })}/>
    <path d="M430 470 L 430 300 Q 430 280 450 280 Q 470 280 470 300 L 470 260 Q 470 240 490 240 Q 510 240 510 260 L 510 290 Q 510 270 530 270 Q 550 270 550 290 L 550 330 Q 550 310 570 315 Q 585 320 585 340 L 580 420 Q 570 470 520 480 L 470 480 Q 440 480 430 470 Z" fill="${a}" opacity=".35" stroke="${a}" stroke-width="4"/>
    <circle cx="500" cy="360" r="160" fill="${a}" opacity=".08"/>`],
  "art-003": ["Art History", (a) => `
    <path d="M140 640 L 140 330 Q 480 80 820 330 L 820 640" ${s({ w: 8 })}/>
    <path d="M200 340 Q 480 150 760 340" ${s({ c: a, w: 4 })} opacity=".6"/>
    ${[260, 400, 560, 700].map((x, i) => `<rect x="${x - 50}" y="${290 - (i === 1 || i === 2 ? 60 : 0)}" width="100" height="60" fill="${["#f9a8d4", "#fcd34d", "#93c5fd", "#fdba74"][i]}" opacity=".6"/>`).join("")}
    <path d="M260 440 L 700 440 M260 440 L 260 640 M700 440 L 700 640 M480 440 L 480 640 M260 540 L 700 540" ${s({ c: "#d6b98c", w: 8 })}/>
    <path d="M260 640 L 480 540 L 700 640" ${s({ c: "#d6b98c", w: 4 })}/>`],
  "art-005": ["Art History", (a) => `
    <path d="M300 200 L 520 150 L 600 330 L 420 380 Z" fill="#a16207" opacity=".85"/>
    <path d="M420 380 L 600 330 L 660 540 L 460 590 Z" fill="#78350f"/>
    <path d="M520 150 L 680 230 L 600 330 Z" fill="#d6b98c"/>
    <circle cx="510" cy="420" r="50" fill="#1c1917"/>
    <path d="M470 160 L 520 600 M500 158 L 545 596" ${s({ c: W, w: 3 })}/>
    <path d="M250 450 L 420 380 L 460 590 L 300 600 Z" fill="${a}" opacity=".35"/>
    <path d="M600 330 L 760 380 L 700 560 L 660 540 Z" fill="#57534e" opacity=".8"/>`],
  "art-008": ["Art History", (a) => `
    <rect x="390" y="230" width="180" height="370" fill="${W}" opacity=".9"/>
    ${[410, 440, 470, 500, 530].map((x) => `<path d="M${x + 10} 240 L ${x + 10} 590" ${s({ c: "#d6cbb3", w: 6 })}/>`).join("")}
    <path d="M350 230 Q 340 180 380 180 L 580 180 Q 620 180 610 230 Z" fill="${W}"/>
    <circle cx="365" cy="205" r="26" ${s({ c: "#d6cbb3", w: 6 })}/><circle cx="595" cy="205" r="26" ${s({ c: "#d6cbb3", w: 6 })}/>
    <rect x="340" y="160" width="280" height="24" fill="${W}"/>
    <rect x="360" y="600" width="240" height="30" fill="${W}"/><rect x="330" y="630" width="300" height="30" fill="${W}" opacity=".85"/>`],
  "art-015": ["Art History", (a) => `
    <rect x="400" y="260" width="140" height="320" rx="20" fill="#9ca3af"/>
    <rect x="400" y="320" width="140" height="160" fill="${a}"/>
    <rect x="440" y="220" width="60" height="44" rx="8" fill="#6b7280"/><rect x="458" y="200" width="24" height="24" rx="4" fill="#111"/>
    ${Array.from({ length: 40 }, (_, i) => { const r = 40 + (i * 37) % 160, t = -2.6 + ((i * 53) % 100) / 100 * 1.2; return `<circle cx="${470 + r * Math.cos(t) - 40}" cy="${210 + r * Math.sin(t) * 0.8}" r="${3 + (i % 4)}" fill="${W}" opacity="${0.15 + ((i * 7) % 10) / 14}"/>`; }).join("")}
    <text x="290" y="200" text-anchor="middle" font-family="Fraunces, serif" font-size="110" fill="${W}" opacity=".85">?</text>`],
  "psy-004": ["Psychology", (a) => `
    <path d="M180 580 L 800 580 M180 580 L 180 160" ${s({ w: 5 })} opacity=".7"/>
    <path d="M190 560 C 230 200 270 170 320 260 C 380 380 430 480 520 440 C 620 390 700 330 790 290" ${s({ c: a, w: 9 })}/>
    <circle cx="285" cy="190" r="14" fill="${W}"/><circle cx="470" cy="465" r="14" fill="${W}"/>`],
  "psy-007": ["Psychology", (a) => `
    <path d="M180 580 L 800 580 M180 580 L 180 160" ${s({ w: 5 })} opacity=".7"/>
    <path d="M190 190 C 260 420 340 470 480 490 C 600 505 700 510 790 512" ${s({ c: a, w: 9 })}/>
    ${[260, 400, 540, 680].map((x) => `<path d="M${x} 580 L ${x} 596" ${s({ w: 4 })} opacity=".7"/>`).join("")}
    <circle cx="190" cy="190" r="14" fill="${W}"/>`],
  "psy-010": ["Psychology", (a) => `
    <path d="M330 560 L 330 480 Q 250 450 250 350 Q 250 190 440 180 Q 660 180 680 340 Q 690 400 720 440 L 680 450 L 680 520 Q 680 540 640 540 L 590 540 L 590 600" ${s({ w: 6 })} opacity=".75"/>
    ${Array.from({ length: 7 }, (_, i) => { const t = Math.PI * (0.95 + i * 0.18); return `<circle cx="${465 + 120 * Math.cos(t * 1)}" cy="${330 + 85 * Math.sin(t)}" r="22" fill="${a}" opacity="${0.55 + i * 0.06}"/>`; }).join("")}
    <circle cx="465" cy="330" r="22" fill="${W}"/>`],
};

const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ART);
const out = new URL("../public/cards/", import.meta.url).pathname;
const tmp = mkdtempSync(join(tmpdir(), "card-art-"));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
for (const id of ids) {
  const [disc, draw] = ART[id];
  const [base, accent] = PAL[disc];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720" viewBox="0 0 960 720">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07070b"/><stop offset="1" stop-color="${base}"/></linearGradient>
    <radialGradient id="spot" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="${accent}" stop-opacity=".28"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
    <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
    <filter id="soft"><feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#000" flood-opacity=".45"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0"/></filter>
  </defs>
  <rect width="960" height="720" fill="url(#bg)"/>
  <rect width="960" height="720" fill="url(#spot)"/>
  <g filter="url(#soft)">${draw(accent)}</g>
  <rect width="960" height="720" fill="url(#vig)"/>
  <rect width="960" height="720" filter="url(#grain)"/>
</svg>`;
  const html = join(tmp, `${id}.html`);
  writeFileSync(html, `<html><head><style>@font-face{font-family:Fraunces;src:url(file://${process.cwd()}/node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2)}body{margin:0}</style></head><body>${svg}</body></html>`);
  await page.goto(`file://${html}`);
  await page.evaluate(() => document.fonts.ready);
  const png = join(tmp, `${id}.png`);
  await page.screenshot({ path: png });
  execFileSync("convert", [png, "-quality", "80", join(out, `${id}.webp`)]);
  console.log("drew", id);
}
await browser.close();
