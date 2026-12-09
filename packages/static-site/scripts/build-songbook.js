// Builds the "Weihnachtslieder" book (a list of chapters, one per song) from
// the plain text files in `songbook/`, and writes it into the data directory of
// the books package, where `loadContent()` finds it. See songbook/README.md.
//
// Usage:
//   node scripts/build-songbook.js           # write the JSON file
//   node scripts/build-songbook.js --check   # fail if the JSON file is outdated

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const songsDir = join(root, "songbook");
export const outFile = join(
  root,
  "..",
  "keybr-content-books",
  "lib",
  "data",
  "de-weihnachtslieder.json",
);

/**
 * Parses one song file. The header lines (`Titel:`, `Text:`, `Quelle:`)
 * come first, then a blank line, then the stanzas, separated by blank lines.
 * The lines of a stanza are joined by spaces, because the lessons split the
 * text into words anyway.
 */
export function parseSong(source, name = "song") {
  const [head, ...stanzas] = source.trim().split(/\r?\n\s*\r?\n/);
  const header = new Map();
  for (const line of head.split(/\r?\n/)) {
    const match = /^(Titel|Text|Quelle):\s*(.+)$/.exec(line);
    if (match == null) {
      throw new Error(`${name}: unexpected header line "${line}"`);
    }
    header.set(match[1], match[2].trim());
  }
  for (const key of ["Titel", "Text", "Quelle"]) {
    if (!header.has(key)) {
      throw new Error(`${name}: missing header "${key}:"`);
    }
  }
  const paragraphs = stanzas
    .map((stanza) =>
      stanza
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line !== "")
        .join(" "),
    )
    .filter((paragraph) => paragraph !== "");
  if (paragraphs.length === 0) {
    throw new Error(`${name}: no stanzas`);
  }
  return [header.get("Titel"), paragraphs];
}

export function buildContent(dir = songsDir) {
  return readdirSync(dir)
    .filter((name) => /^\d+-.*\.txt$/.test(name))
    .sort()
    .map((name) => parseSong(readFileSync(join(dir, name), "utf-8"), name));
}

export function render(content) {
  return JSON.stringify(content, null, 2) + "\n";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = render(buildContent());
  if (process.argv.includes("--check")) {
    let current = null;
    try {
      current = readFileSync(outFile, "utf-8");
    } catch {
      // Missing.
    }
    if (current !== text) {
      console.error(
        "de-weihnachtslieder.json is outdated, run: node scripts/build-songbook.js",
      );
      process.exit(1);
    }
    console.log("build-songbook: OK (up to date)");
  } else {
    writeFileSync(outFile, text);
    console.log(`build-songbook: wrote ${outFile}`);
  }
}
