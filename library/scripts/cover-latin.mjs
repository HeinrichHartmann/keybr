// Generates the two Latin book covers (original drawings, no artwork), like
// cover-gospels.mjs: HTML card + headless Chrome + sips (macOS).
// Usage: node scripts/cover-latin.mjs <output-dir>

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = process.argv[2];
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const work = join(tmpdir(), "keybr-latin-covers");
mkdirSync(work, { recursive: true });

const covers = {
  "la-caesar-de-bello-gallico": {
    colors: ["#4a1414", "#8c2a22", "#c9694a"],
    top: "COMMENTARII DE",
    title: "BELLO GALLICO",
    size: 19,
    foot: "C. IVLIVS CAESAR",
    // A laurel wreath around a helmet-like crest and two crossed spears.
    symbol: `<g stroke-width="1.3">
      <path d="M-30 30 C-44 10 -44 -14 -26 -32"/><path d="M30 30 C44 10 44 -14 26 -32"/>
      ${[-26, -14, -2, 10, 22].map((y) => `<ellipse cx="-38" cy="${y}" rx="3.5" ry="7" transform="rotate(-20 -38 ${y})"/><ellipse cx="38" cy="${y}" rx="3.5" ry="7" transform="rotate(20 38 ${y})"/>`).join("")}
      <path d="M-14 14 V-6 C-14 -22 14 -22 14 -6 V14Z"/><path d="M-14 4 H14"/><path d="M0 -22 V-34 M-6 -30 C-4 -38 4 -38 6 -30"/>
      <path d="M-24 34 L24 -26 M24 34 L-24 -26"/></g>`,
  },
  "la-ovid-metamorphoses": {
    colors: ["#143a4a", "#2b6f86", "#8cc3cf"],
    top: "PUBLIUS OVIDIUS NASO",
    title: "METAMORPHOSES",
    size: 17,
    foot: "LIBRI XV",
    // A tree turning into a woman's hands: branches that become a swirl of waves.
    symbol: `<g stroke-width="1.3">
      <path d="M0 40 V0"/><path d="M0 14 C-10 8 -18 6 -26 -2"/><path d="M0 4 C10 -2 18 -4 26 -14"/><path d="M0 -6 C-6 -14 -12 -18 -18 -28"/><path d="M0 -10 C6 -20 12 -26 20 -32"/>
      <path d="M-20 -2 q-4 -6 2 -9 M26 -14 q2 -8 9 -7 M-18 -28 q-5 -4 -1 -9 M20 -32 q4 -6 10 -3"/>
      <path d="M-36 40 q9 -10 18 0 t18 0 t18 0 t18 0" /><path d="M-36 48 q9 -10 18 0 t18 0 t18 0 t18 0" opacity=".6"/></g>`,
  },
  "la-cicero-de-senectute": {
    colors: ["#3b2a14", "#9a6a2a", "#e3b866"],
    top: "M. TVLLIVS CICERO",
    title: "DE SENECTUTE",
    size: 19,
    foot: "CATO MAIOR",
    // A setting sun over the horizon.
    symbol: `<g stroke-width="1.3"><path d="M-36 20 H36"/><path d="M-22 20 A22 22 0 0 1 22 20"/>
      <path d="M0 -12 V-22 M-20 -6 L-27 -13 M20 -6 L27 -13 M-30 6 H-40 M30 6 H40"/><path d="M-28 30 H28 M-18 38 H18" opacity=".6"/></g>`,
  },
  "la-cicero-de-amicitia": {
    colors: ["#3d1b3b", "#8a3d7e", "#d98bb4"],
    top: "M. TVLLIVS CICERO",
    title: "DE AMICITIA",
    size: 19,
    foot: "LAELIVS",
    // Two interlocked rings.
    symbol: `<g stroke-width="1.6"><circle cx="-12" cy="0" r="22"/><circle cx="12" cy="0" r="22"/></g>`,
  },
  "la-seneca-de-brevitate-vitae": {
    colors: ["#1b2a3d", "#3c5f8a", "#9bb8d9"],
    top: "L. ANNAEVS SENECA",
    title: "DE BREVITATE VITAE",
    size: 14,
    foot: "AD PAVLINVM",
    // An hourglass.
    symbol: `<g stroke-width="1.4"><path d="M-22 -38 H22 M-22 38 H22"/><path d="M-18 -38 C-18 -8 -2 -6 -2 0 C-2 6 -18 8 -18 38 M18 -38 C18 -8 2 -6 2 0 C2 6 18 8 18 38"/><path d="M-10 32 H10 M-6 22 H6 M0 0 V20" opacity=".7"/></g>`,
  },
  "la-seneca-epistulae-morales": {
    colors: ["#2b3d1b", "#5f8a3c", "#bcd98b"],
    top: "L. ANNAEVS SENECA",
    title: "EPISTVLAE MORALES",
    size: 14,
    foot: "AD LVCILIVM",
    // A rolled letter with a seal.
    symbol: `<g stroke-width="1.3"><rect x="-30" y="-24" width="60" height="48" rx="3"/><path d="M-30 -24 L0 4 L30 -24"/><circle cx="0" cy="4" r="6"/><path d="M-30 24 L-8 2 M30 24 L8 2" opacity=".7"/></g>`,
  },
  "la-sallust-bellum-catilinae": {
    colors: ["#3d1414", "#7a1f1f", "#d96b5a"],
    top: "C. SALLVSTIVS CRISPVS",
    title: "BELLVM CATILINAE",
    size: 16,
    foot: "CONIVRATIO",
    // A dagger.
    symbol: `<g stroke-width="1.4"><path d="M0 -40 L8 -6 H-8Z"/><path d="M-16 -6 H16 M-4 -6 V20 M4 -6 V20"/><path d="M-6 20 H6 V34 H-6Z"/></g>`,
  },
  "la-caesar-de-bello-civili": {
    colors: ["#40281a", "#8a4a22", "#e0a066"],
    top: "C. IVLIVS CAESAR",
    title: "DE BELLO CIVILI",
    size: 17,
    foot: "RVBICO",
    // Two opposing arrows over a river.
    symbol: `<g stroke-width="1.4"><path d="M-40 -14 H-4 M-12 -22 L-4 -14 L-12 -6"/><path d="M40 6 H4 M12 -2 L4 6 L12 14"/>
      <path d="M-40 30 q9 -8 18 0 t18 0 t18 0 t18 0" opacity=".7"/></g>`,
  },
  "la-tacitus-germania": {
    colors: ["#14301f", "#2f6b46", "#8ccfa1"],
    top: "P. CORNELIVS TACITVS",
    title: "GERMANIA",
    size: 21,
    foot: "DE ORIGINE ET SITV",
    // Three fir trees.
    symbol: `<g stroke-width="1.3"><path d="M0 -36 L-16 -6 H-7 L-20 18 H20 L7 -6 H16Z"/><path d="M0 18 V34"/>
      <path d="M-34 -2 L-44 18 H-24Z M34 -2 L24 18 H44Z" opacity=".7"/></g>`,
  },
  "la-vergil-aeneis": {
    colors: ["#401a2e", "#8a2a55", "#e07a9a"],
    top: "P. VERGILIVS MARO",
    title: "AENEIS",
    size: 24,
    foot: "LIBRI XII",
    // A ship under sail.
    symbol: `<g stroke-width="1.4"><path d="M-30 10 H30 L22 26 H-22Z"/><path d="M0 10 V-36"/><path d="M0 -34 C22 -26 22 -4 0 4Z"/><path d="M-36 34 q9 -8 18 0 t18 0 t18 0 t18 0" opacity=".7"/></g>`,
  },
  "la-horace-carmina": {
    colors: ["#2b2b14", "#7a7a1f", "#d9d96b"],
    top: "Q. HORATIVS FLACCVS",
    title: "CARMINA",
    size: 24,
    foot: "LIBRI IV",
    // A lyre.
    symbol: `<g stroke-width="1.4"><path d="M-22 -30 C-30 -4 -22 24 0 26 C22 24 30 -4 22 -30"/><path d="M-22 -30 H22"/><path d="M-10 -30 V22 M0 -30 V26 M10 -30 V22" opacity=".8"/><path d="M-14 34 H14"/></g>`,
  },
  "la-vulgate-iohannes": {
    colors: ["#1b1b3d", "#3c3c8a", "#c8b6f0"],
    top: "VVLGATA",
    title: "EVANGELIVM SECVNDVM IOHANNEM",
    size: 11,
    foot: "IN PRINCIPIO ERAT VERBVM",
    // Rays of light around a circle.
    symbol: `<g stroke-width="1.3"><circle cx="0" cy="0" r="14"/>${Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return `<path d="M${(Math.cos(a) * 22).toFixed(1)} ${(Math.sin(a) * 22).toFixed(1)} L${(Math.cos(a) * 38).toFixed(1)} ${(Math.sin(a) * 38).toFixed(1)}"/>`;
    }).join("")}</g>`,
  },
  "la-vulgate-matthaeus": {
    colors: ["#3d1b1b", "#8a3c3c", "#f0b6b6"],
    top: "VVLGATA",
    title: "EVANGELIVM SECVNDVM MATTHAEVM",
    size: 11,
    foot: "LIBER GENERATIONIS",
    // Rays of light around a circle.
    symbol: `<g stroke-width="1.3"><circle cx="0" cy="0" r="14"/>${Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return `<path d="M${(Math.cos(a) * 22).toFixed(1)} ${(Math.sin(a) * 22).toFixed(1)} L${(Math.cos(a) * 38).toFixed(1)} ${(Math.sin(a) * 38).toFixed(1)}"/>`;
    }).join("")}</g>`,
  },
  "la-vulgate-marcus": {
    colors: ["#1b3d2b", "#3c8a5f", "#b6f0cf"],
    top: "VVLGATA",
    title: "EVANGELIVM SECVNDVM MARCVM",
    size: 11,
    foot: "INITIVM EVANGELII",
    // Rays of light around a circle.
    symbol: `<g stroke-width="1.3"><circle cx="0" cy="0" r="14"/>${Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return `<path d="M${(Math.cos(a) * 22).toFixed(1)} ${(Math.sin(a) * 22).toFixed(1)} L${(Math.cos(a) * 38).toFixed(1)} ${(Math.sin(a) * 38).toFixed(1)}"/>`;
    }).join("")}</g>`,
  },
  "la-vulgate-lucas": {
    colors: ["#3d331b", "#8a763c", "#f0dfb6"],
    top: "VVLGATA",
    title: "EVANGELIVM SECVNDVM LVCAM",
    size: 11,
    foot: "QVONIAM QVIDEM MVLTI",
    // Rays of light around a circle.
    symbol: `<g stroke-width="1.3"><circle cx="0" cy="0" r="14"/>${Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return `<path d="M${(Math.cos(a) * 22).toFixed(1)} ${(Math.sin(a) * 22).toFixed(1)} L${(Math.cos(a) * 38).toFixed(1)} ${(Math.sin(a) * 38).toFixed(1)}"/>`;
    }).join("")}</g>`,
  },
  "la-newton-principia": {
    colors: ["#101c30", "#26407a", "#7fa6e0"],
    top: "ISAACVS NEWTONVS",
    title: "PRINCIPIA",
    size: 21,
    foot: "PHILOSOPHIAE NATVRALIS",
    // An ellipse orbit around a sun with a planet.
    symbol: `<g stroke-width="1.3"><ellipse cx="0" cy="0" rx="40" ry="22" transform="rotate(-20)"/><circle cx="-10" cy="4" r="5"/><circle cx="31" cy="-24" r="3.5"/></g>`,
  },
};

for (const [id, c] of Object.entries(covers)) {
  const [c1, c2, c3] = c.colors;
  const html = `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;width:200px;height:300px;overflow:hidden}
body{background:linear-gradient(160deg,${c1},${c2} 60%,${c3});font-family:Georgia,"Times New Roman",serif;color:#f7efdc;position:relative}
.f{position:absolute;inset:10px;border:1.5px solid rgba(247,239,220,.7)}
.g{position:absolute;inset:15px;border:.5px solid rgba(247,239,220,.5)}
.t{position:absolute;top:32px;left:0;right:0;text-align:center;font-size:8.5px;letter-spacing:1.6px;opacity:.9}
h1{position:absolute;top:56px;left:0;right:0;margin:0;text-align:center;font-size:${c.size}px;letter-spacing:1px;font-weight:normal}
svg{position:absolute;left:50px;top:112px}
.a{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:9px;letter-spacing:1.4px;opacity:.85}
</style><div class="f"></div><div class="g"></div>
<div class="t">${c.top}</div><h1>${c.title}</h1>
<svg width="100" height="100" viewBox="-50 -50 100 100" fill="none" stroke="#f7efdc" stroke-linejoin="round" stroke-linecap="round">${c.symbol}</svg>
<div class="a">${c.foot}</div>`;
  const base = join(work, id);
  writeFileSync(`${base}.html`, html);
  execFileSync(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=2",
      "--window-size=200,300",
      `--screenshot=${base}.png`,
      `file://${base}.html`,
    ],
    { stdio: "ignore" },
  );
  execFileSync(
    "sips",
    [
      "-s",
      "format",
      "jpeg",
      "-s",
      "formatOptions",
      "85",
      `${base}.png`,
      "--out",
      join(out, `cover-image-${id}.jpg`),
    ],
    { stdio: "ignore" },
  );
  console.log(`cover-image-${id}.jpg`);
}
