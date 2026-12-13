// Converts the Project Gutenberg text of the Dhammapada (ebook #2017,
// translated by F. Max Müller, public domain) into the library source format.
//
// Usage: node scripts/book-dhammapada.mjs <pg2017.txt> texts/en-dhammapada.md
//
// Keep jointly translated verses together, with the original references.

import { readFileSync, writeFileSync } from "node:fs";
import { renderText } from "../../packages/static-site/scripts/texts.js";

const [input, output] = process.argv.slice(2);
const text = readFileSync(input, "utf-8").replaceAll("\r\n", "\n");
const start = text.indexOf("Chapter I. The Twin-Verses");
const end = text.indexOf("*** END OF THE PROJECT GUTENBERG EBOOK");
if (start < 0 || end < 0) {
  throw new Error("unexpected text layout");
}

const body = text.slice(start, end);
const chapters = [];
let nextVerse = 1;
for (const block of body.split(/\n\s*\n/)) {
  const raw = block.trim();
  if (raw === "") {
    continue;
  }
  const heading = /^Chapter [IVXL]+\.\s+(.*)$/s.exec(raw);
  if (heading != null) {
    chapters.push({
      title: clean(heading[1].replaceAll("\n", " ")).replace(/\.$/, ""),
      paragraphs: [],
    });
    continue;
  }
  const verse = /^(\d+(?:,\s*\d+)*)\.\s+(.*)$/s.exec(raw);
  if (verse != null && chapters.length > 0) {
    const numbers = verse[1].split(/,\s*/).map(Number);
    for (const n of numbers) {
      if (n !== nextVerse++) throw new Error(`unexpected verse ${n}`);
    }
    const ref =
      numbers.length === 1 ? numbers[0] : `${numbers[0]}-${numbers.at(-1)}`;
    chapters.at(-1).paragraphs.push(`${ref}. ${clean(verse[2])}`);
  } else if (chapters.length > 0 && chapters.at(-1).paragraphs.length > 0) {
    // A verse continuing after a blank line.
    const last = chapters.at(-1).paragraphs;
    last[last.length - 1] += "\n" + clean(raw);
  }
}

function clean(s) {
  return s
    .split("\n")
    .map((line) =>
      line
        .replace(/\s*--\s*/g, " - ")
        .replace(/_/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .join("\n");
}

if (chapters.length !== 26 || nextVerse !== 424) {
  throw new Error(
    `unexpected result: ${chapters.length} chapters, ${nextVerse - 1} verses`,
  );
}
writeFileSync(
  output,
  renderText(
    {
      id: "en-dhammapada",
      title: "The Dhammapada",
      language: "en",
      author: "F. Max Müller (translator)",
      collection: "wisdom",
      numberedVerses: true,
      lineBreaks: "preserve",
      source: "https://www.gutenberg.org/ebooks/2017",
    },
    chapters,
  ),
);
