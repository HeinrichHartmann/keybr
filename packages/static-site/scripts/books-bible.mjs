// Converts the four gospels from eBible.org USFM files into the book JSON
// format of keybr-content-books: a list of [chapter title, [paragraphs]].
//
// Sources (both public domain, https://ebible.org/Scriptures/):
//   English: World English Bible, eng-web_usfm.zip  (files NN-XXXeng-web.usfm)
//   German:  Luther Bible 1912,   deu1912_usfm.zip  (files NNXXXdeu1912.usfm)
//
// Usage: node scripts/books-bible.mjs <web-usfm-dir> <luther-usfm-dir> <output-dir>
//
// Output: en-matthew.json, en-mark.json, en-luke.json, en-john.json and the
// same with the prefix de-. Paragraphs are the USFM paragraphs; verse numbers,
// word-level reference markup and footnotes are removed. Text is made easy to
// type: English becomes plain ASCII, German keeps umlauts and the sharp s.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [webDir, lutherDir, outDir] = process.argv.slice(2);

const asciiMap = new Map(
  Object.entries({
    "“": '"',
    "”": '"',
    "„": '"',
    "‟": '"',
    "«": '"',
    "»": '"',
    "‘": "'",
    "’": "'",
    "‚": "'",
    "‹": "'",
    "›": "'",
    "—": " - ",
    "–": " - ",
    "…": "...",
    " ": " ",
  }),
);

const gospels = [
  { code: "MAT", name: "matthew", chapters: 28, verses: 1071 },
  { code: "MRK", name: "mark", chapters: 16, verses: 678 },
  { code: "LUK", name: "luke", chapters: 24, verses: 1151 },
  { code: "JHN", name: "john", chapters: 21, verses: 879 },
];

const languages = [
  { prefix: "en", dir: webDir, chapter: "Chapter", ascii: true },
  { prefix: "de", dir: lutherDir, chapter: "Kapitel", ascii: false },
];

for (const { prefix, dir, chapter, ascii } of languages) {
  for (const { code, name, chapters, verses } of gospels) {
    const file = readdirSync(dir).find(
      (f) => f.includes(code) && f.endsWith(".usfm"),
    );
    if (file == null) {
      throw new Error(`no ${code} file in ${dir}`);
    }
    const result = convert(
      readFileSync(join(dir, file), "utf-8"),
      chapter,
      ascii,
    );
    const chapterCount = result.content.length;
    if (chapterCount !== chapters || Math.abs(result.verses - verses) > 5) {
      throw new Error(
        `${prefix}-${name}: ${chapterCount} chapters, ${result.verses} verses, expected ${chapters}/${verses}`,
      );
    }
    writeFileSync(
      join(outDir, `${prefix}-${name}.json`),
      JSON.stringify(result.content),
    );
    const paragraphs = result.content.reduce((n, [, p]) => n + p.length, 0);
    console.log(
      `${prefix}-${name}: ${chapterCount} chapters, ${paragraphs} paragraphs, ${result.verses} verses`,
    );
  }
}

function convert(usfm, chapterWord, ascii) {
  const content = [];
  let paragraph = null;
  let verses = 0;
  const flush = () => {
    if (paragraph != null) {
      const text = tidy(paragraph, ascii);
      if (text !== "" && content.length > 0) {
        const paras = content.at(-1)[1];
        // Merge tiny fragments into the previous paragraph.
        if (text.length < 40 && paras.length > 0) {
          paras[paras.length - 1] += " " + text;
        } else {
          paras.push(text);
        }
      }
      paragraph = null;
    }
  };
  for (const line of usfm.replaceAll("\r\n", "\n").split("\n")) {
    const m = /^\\([a-z0-9]+)\*?\s?(.*)$/.exec(line);
    if (m == null) {
      if (paragraph != null) {
        paragraph += " " + line;
      }
      continue;
    }
    const [, marker, rest] = m;
    switch (marker) {
      case "c": {
        flush();
        content.push([`${chapterWord} ${rest.trim()}`, []]);
        break;
      }
      case "p":
      case "m":
      case "pi":
      case "pmo":
      case "pc": {
        flush();
        paragraph = rest;
        break;
      }
      case "q":
      case "q1":
      case "q2":
      case "q3": {
        // Poetry lines continue the running paragraph.
        paragraph = (paragraph ?? "") + " " + rest;
        break;
      }
      case "v": {
        verses++;
        // Some sources have no paragraph markers: start a new paragraph at a
        // verse boundary once the running one is long enough.
        if (paragraph != null && tidy(paragraph, ascii).length >= 400) {
          flush();
        }
        paragraph =
          (paragraph ?? "") + " " + rest.replace(/^\d+[a-z]?(-\d+)?\s*/, "");
        break;
      }
      default:
        // Headers, titles and other markers outside the text.
        break;
    }
  }
  flush();
  return { content: content.filter(([, p]) => p.length > 0), verses };
}

function tidy(s, ascii) {
  let text = s
    .replace(/\\f\s.*?\\f\*/g, "") // footnotes
    .replace(/\\x\s.*?\\x\*/g, "") // cross references
    .replace(/\\w\s+([^|\\]*)\|[^\\]*\\w\*/g, "$1") // words with Strong numbers
    .replace(/\\w\s+([^\\]*)\\w\*/g, "$1")
    .replace(/\\\+?[a-z]+\d?\*?/g, "") // remaining inline markers
    .replace(/[|]strong="[^"]*"/g, "");
  let out = "";
  for (const ch of text) {
    out += asciiMap.get(ch) ?? ch;
  }
  if (ascii) {
    out = out.normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  out = out.replace(/\s+/g, " ").trim();
  const allowed = ascii ? /^[\x20-\x7e]*$/ : /^[\x20-\x7eäöüÄÖÜß]*$/;
  if (!allowed.test(out)) {
    const bad = [...out].filter((c) => !allowed.test(c));
    throw new Error(
      `unexpected characters ${JSON.stringify(bad)} in: ${out.slice(0, 80)}`,
    );
  }
  if (/[\\|{}[\]]/.test(out)) {
    throw new Error(`leftover markup in: ${out.slice(0, 120)}`);
  }
  return out;
}
