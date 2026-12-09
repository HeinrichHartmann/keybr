// Converts the Project Gutenberg text of the Dhammapada (ebook #2017,
// translated by F. Max Müller, public domain) into the book JSON format of
// keybr-content-books: a list of [chapter title, [paragraphs]].
//
// Usage: node scripts/book-dhammapada.mjs <pg2017.txt> <output.json>
//
// Each verse is one paragraph. Verse numbers are removed, and typographic
// oddities are replaced by what is easy to type.

import { readFileSync, writeFileSync } from "node:fs";

const [input, output] = process.argv.slice(2);
const text = readFileSync(input, "utf-8").replaceAll("\r\n", "\n");
const start = text.indexOf("Chapter I. The Twin-Verses");
const end = text.indexOf("*** END OF THE PROJECT GUTENBERG EBOOK");
if (start < 0 || end < 0) {
  throw new Error("unexpected text layout");
}

const body = text.slice(start, end);
const chapters = [];
for (const block of body.split(/\n\s*\n/)) {
  const raw = block.trim();
  if (raw === "") {
    continue;
  }
  const heading = /^Chapter [IVXL]+\.\s+(.*)$/s.exec(raw);
  if (heading != null) {
    chapters.push([clean(heading[1]).replace(/\.$/, ""), []]);
    continue;
  }
  const verse = /^(\d+(?:,\s*\d+)*)\.\s+(.*)$/s.exec(raw);
  if (verse != null && chapters.length > 0) {
    chapters.at(-1)[1].push(clean(verse[2]));
  } else if (chapters.length > 0 && chapters.at(-1)[1].length > 0) {
    // A verse continuing after a blank line.
    const last = chapters.at(-1)[1];
    last[last.length - 1] += " " + clean(raw);
  }
}

function clean(s) {
  return s
    .replace(/\s*\n\s*/g, " ")
    .replace(/\s*--\s*/g, " - ")
    .replace(/_/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const verses = chapters.reduce((n, [, p]) => n + p.length, 0);
if (chapters.length !== 26 || verses < 410) {
  throw new Error(
    `unexpected result: ${chapters.length} chapters, ${verses} verses`,
  );
}
writeFileSync(output, JSON.stringify(chapters));
console.log(`${chapters.length} chapters, ${verses} verses`);
