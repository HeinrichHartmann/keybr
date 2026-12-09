// Renders the cover image of the "Weihnachtslieder" book, an original
// illustration (no third-party artwork), with headless Chrome. The result is
// committed, so this script only needs to run when the design changes.
//
// Usage: node scripts/build-songbook-cover.js
// Environment: CHROME_PATH selects the Chrome executable.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { launchChrome } from "./chrome.js";

const width = 400;
const height = 552; // The aspect ratio of upstream's cover images (200x276).
const outFile = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "keybr-content",
  "assets",
  "cover-image-de-weihnachtslieder.jpg",
);

// A small deterministic generator, so that the picture is reproducible.
function random(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function stars() {
  const r = random(7);
  let out = "";
  for (let i = 0; i < 70; i++) {
    const x = r() * width;
    const y = r() * height * 0.55;
    const size = 0.6 + r() * 1.6;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(1)}" fill="#fff" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`;
  }
  return out;
}

function snow() {
  const r = random(21);
  let out = "";
  for (let i = 0; i < 55; i++) {
    const x = r() * width;
    const y = r() * height;
    const size = 1.2 + r() * 2.6;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(1)}" fill="#fff" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
  }
  return out;
}

function tier(cx, top, w, h) {
  // One tier of the fir tree with a snowy edge.
  return `
    <path d="M${cx} ${top} L${cx + w / 2} ${top + h} L${cx - w / 2} ${top + h} Z" fill="#14502f"/>
    <path d="M${cx} ${top} L${cx + w / 2} ${top + h} L${cx + w / 2 - 14} ${top + h - 12} L${cx} ${top + h * 0.55} L${cx - w / 2 + 14} ${top + h - 12} L${cx - w / 2} ${top + h} Z" fill="#1c6b3f" opacity="0.9"/>
    <path d="M${cx - w / 2} ${top + h} q${w / 8} -12 ${w / 4} 0 q${w / 8} -12 ${w / 4} 0 q${w / 8} -12 ${w / 4} 0 q${w / 8} -12 ${w / 4} 0 l0 -5 l${-w} 0 Z" fill="#f4f8ff"/>`;
}

const baubles = [
  [165, 285, "#e23b3b"],
  [232, 318, "#f2c14e"],
  [150, 352, "#4aa3df"],
  [212, 372, "#e23b3b"],
  [262, 396, "#f2c14e"],
  [128, 408, "#f2c14e"],
  [188, 428, "#4aa3df"],
  [244, 441, "#e23b3b"],
]
  .map(
    ([x, y, c]) =>
      `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/><circle cx="${x - 2.4}" cy="${y - 2.4}" r="2" fill="#fff" opacity="0.7"/>`,
  )
  .join("");

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0a1633"/>
      <stop offset="0.6" stop-color="#1b3a73"/>
      <stop offset="1" stop-color="#3b6ea8"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#ffe9a8" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#sky)"/>
  ${stars()}
  <circle cx="200" cy="205" r="95" fill="url(#glow)"/>
  <!-- hills -->
  <path d="M0 462 Q90 420 200 448 T400 436 L400 552 L0 552 Z" fill="#dce8f7"/>
  <path d="M0 492 Q120 462 230 484 T400 474 L400 552 L0 552 Z" fill="#f4f8ff"/>
  <!-- tree -->
  <rect x="190" y="440" width="22" height="34" fill="#5b3a21"/>
  ${tier(201, 262, 150, 100)}
  ${tier(201, 312, 190, 110)}
  ${tier(201, 366, 230, 112)}
  ${baubles}
  <polygon points="201,230 207,250 228,250 211,262 217,282 201,270 185,282 191,262 174,250 195,250" fill="#ffd34d" stroke="#fff3b8" stroke-width="1.5"/>
  ${snow()}
  <!-- title -->
  <g font-family="Georgia, 'Times New Roman', serif" text-anchor="middle">
    <text x="200" y="92" font-size="47" font-weight="bold" fill="#ffe9a8">Weihnachts-</text>
    <text x="200" y="142" font-size="47" font-weight="bold" fill="#ffe9a8">lieder</text>
    <path d="M110 164 H290" stroke="#ffe9a8" stroke-width="1.6" opacity="0.7"/>
    <path d="M200 156 l5 8 l-5 8 l-5 -8 Z" fill="#ffe9a8"/>
  </g>
</svg>`;

const html = `<!doctype html><html><head><style>html, body { margin: 0; overflow: hidden; background: #000; } svg { display: block; }</style></head><body>${svg}</body></html>`;

const chrome = await launchChrome();
try {
  const { send } = chrome;
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.navigate", {
    url: `data:text/html;charset=utf-8,${encodeURIComponent(html)}`,
  });
  await new Promise((resolve) => setTimeout(resolve, 800));
  const { data } = await send("Page.captureScreenshot", {
    format: "jpeg",
    quality: 90,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  writeFileSync(outFile, Buffer.from(data, "base64"));
  console.log(`build-songbook-cover: wrote ${outFile}`);
} finally {
  await chrome.close();
}
