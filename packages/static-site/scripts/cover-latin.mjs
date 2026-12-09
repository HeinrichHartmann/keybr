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
