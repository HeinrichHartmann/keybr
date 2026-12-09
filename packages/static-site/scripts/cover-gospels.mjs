// Generates the eight gospel cover images (original drawings, no artwork):
// a small HTML card rendered with headless Chrome and converted with sips
// (macOS). Usage: node scripts/cover-gospels.mjs <output-dir>
//
// The symbols follow the old tradition of the evangelists in a simple form:
// a star (Matthew), a sun with a mane of rays (Mark, the lion), a chalice
// (Luke, the sacrifice) and a feather (John, the eagle).

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = process.argv[2];
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const work = join(tmpdir(), "keybr-gospel-covers");
mkdirSync(work, { recursive: true });

const symbols = {
  matthew: `<polygon points="0,-40 9,-9 40,0 9,9 0,40 -9,9 -40,0 -9,-9"/><circle r="4"/>`,
  mark: `<circle r="16"/><circle r="9"/>${Array.from({ length: 16 }, (_, i) => `<path d="M-4 -22 L0 -40 L4 -22" transform="rotate(${i * 22.5})"/>`).join("")}`,
  luke: `<path d="M-22 -34 H22 C22 -8 12 0 4 6 V24 H20 V32 H-20 V24 H-4 V6 C-12 0 -22 -8 -22 -34Z"/><path d="M-22 -20 H22" opacity=".7"/><circle cx="0" cy="-44" r="3"/>`,
  john: `<path d="M30 -40 C-10 -34 -34 -6 -34 34 C-12 26 12 6 30 -40Z"/><path d="M-34 34 L-40 42"/><path d="M26 -30 C0 -16 -16 4 -28 28" opacity=".7"/><path d="M12 -20 L-4 -12 M4 -8 L-12 0 M-4 4 L-20 12" opacity=".6"/>`,
};

const names = {
  en: {
    top: ["THE GOSPEL", "ACCORDING TO"],
    gospels: { matthew: "MATTHEW", mark: "MARK", luke: "LUKE", john: "JOHN" },
    foot: "World English Bible",
  },
  de: {
    top: ["DAS EVANGELIUM", "NACH"],
    gospels: {
      matthew: "MATTHÄUS",
      mark: "MARKUS",
      luke: "LUKAS",
      john: "JOHANNES",
    },
    foot: "Luther-Bibel 1912",
  },
};

const colors = {
  matthew: ["#1c2f5a", "#3f6aa8", "#8fb2dd"],
  mark: ["#5a1f1f", "#a3402f", "#d98b5f"],
  luke: ["#1f4a35", "#3c7d59", "#92c4a0"],
  john: ["#3b2a5f", "#6c52a0", "#b7a3dc"],
};

for (const [lang, t] of Object.entries(names)) {
  for (const [key, title] of Object.entries(t.gospels)) {
    const [c1, c2, c3] = colors[key];
    const size = title.length > 7 ? 19 : 24;
    const html = `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;width:200px;height:300px;overflow:hidden}
body{background:linear-gradient(160deg,${c1},${c2} 60%,${c3});font-family:Georgia,"Times New Roman",serif;color:#f7efdc;position:relative}
.f{position:absolute;inset:10px;border:1.5px solid rgba(247,239,220,.7)}
.g{position:absolute;inset:15px;border:.5px solid rgba(247,239,220,.5)}
.t{position:absolute;top:30px;left:0;right:0;text-align:center;font-size:8.5px;letter-spacing:1.6px;opacity:.9;line-height:13px}
h1{position:absolute;top:62px;left:0;right:0;margin:0;text-align:center;font-size:${size}px;letter-spacing:1px;font-weight:normal}
svg{position:absolute;left:50px;top:112px}
.a{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:9px;letter-spacing:1px;opacity:.85}
</style><div class="f"></div><div class="g"></div>
<div class="t">${t.top.join("<br>")}</div><h1>${title}</h1>
<svg width="100" height="100" viewBox="-50 -50 100 100" fill="none" stroke="#f7efdc" stroke-width="1.3" stroke-linejoin="round">${symbols[key]}</svg>
<div class="a">${t.foot}</div>`;
    const base = join(work, `${lang}-${key}`);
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
        join(out, `cover-image-${lang}-${key}.jpg`),
      ],
      { stdio: "ignore" },
    );
    console.log(`cover-image-${lang}-${key}.jpg`);
  }
}
