// Builds the books made of the plain text files of this package ("songbook/",
// "goethe/"): every file is one chapter. The generated JSON is written into the
// data directory of the books package, where `loadContent()` finds it. See
// songbook/README.md.
//
// Usage:
//   node scripts/build-books.js           # write the JSON files
//   node scripts/build-books.js --check   # fail if a JSON file is outdated

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "..", "keybr-content-books", "lib", "data");

/** The books: the directory of the chapter files and the generated file. */
export const books = [
  {
    dir: join(root, "songbook"),
    out: join(dataDir, "de-weihnachtslieder.json"),
  },
  { dir: join(root, "goethe"), out: join(dataDir, "de-goethe-gedichte.json") },
];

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

export function buildContent(dir) {
  return readdirSync(dir)
    .filter((name) => /^\d+-.*\.txt$/.test(name))
    .sort()
    .map((name) => parseSong(readFileSync(join(dir, name), "utf-8"), name));
}

export function render(content) {
  return JSON.stringify(content, null, 2) + "\n";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  let outdated = 0;
  for (const { dir, out } of books) {
    const text = render(buildContent(dir));
    if (check) {
      let current = null;
      try {
        current = readFileSync(out, "utf-8");
      } catch {
        // Missing.
      }
      if (current !== text) {
        console.error(`${out} is outdated, run: node scripts/build-books.js`);
        outdated += 1;
      }
    } else {
      writeFileSync(out, text);
      console.log(`build-books: wrote ${out}`);
    }
  }
  if (check) {
    if (outdated > 0) {
      process.exit(1);
    }
    console.log("build-books: OK (up to date)");
  }
}
