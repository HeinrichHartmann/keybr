// Converts the four gospels from the eBible.org USFM sources in
// library/sources/bible/ (run `make fetch` first) into library/texts/*.md:
// one paragraph per verse, with its verse reference (`numberedVerses`).
//
//   English  World English Bible      eng-web   en-matthew ... en-john
//   German   Lutherbibel 1912         deu1912   de-matthew ... de-john
//   Latin    Vulgata Clementina 1598  latVUC    la-vulgate-matthaeus ...
//
// Usage: node library/scripts/books-gospels.mjs
//
// The German and Latin sources have no paragraph markers (one per chapter),
// so the verse is the unit everywhere. Text that continues after a paragraph
// or poetry marker is joined to its verse. Footnotes, cross references,
// Strong's numbers and the Glossa commentary are dropped. English becomes
// plain ASCII, German keeps umlauts and the sharp s, and Latin is written
// like the other Latin texts of the library: ASCII, "ae" and "oe" for the
// ligatures, "i" for "j".

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  renderText,
  splitFrontMatter,
  textsDir,
} from "../../packages/static-site/scripts/texts.js";

const sources = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "sources",
  "bible",
);

const gospels = [
  { code: "70-MAT", name: "matthew", latin: "matthaeus", chapters: 28 },
  { code: "71-MRK", name: "mark", latin: "marcus", chapters: 16 },
  { code: "72-LUK", name: "luke", latin: "lucas", chapters: 24 },
  { code: "73-JHN", name: "john", latin: "iohannes", chapters: 21 },
];

const editions = [
  {
    archive: "eng-web",
    id: (g) => `en-${g.name}`,
    chapter: "Chapter",
    script: "ascii",
  },
  {
    archive: "deu1912",
    id: (g) => `de-${g.name}`,
    chapter: "Kapitel",
    script: "german",
  },
  {
    archive: "latVUC",
    id: (g) => `la-vulgate-${g.latin}`,
    chapter: "Caput",
    script: "latin",
    edition: "Vulgata Clementina (1598)",
  },
];

const punctuation = new Map(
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

const ignored = /^(id|ide|h|toc[123]|mt\d?|ms\d?|mr|s\d?|sr|r|d|cl|cp|b|rem|sp)$/;
const continuations = /^(p|m|mi|nb|pi\d?|q\d?|qa|qc|qm\d?|li\d?|pmo|pm|pmc|pmr|qr|cls)$/;

function clean(raw, script) {
  let text = raw
    .replace(/\\f\s.*?\\f\*/g, "")
    .replace(/\\x\s.*?\\x\*/g, "")
    .replace(/\\\+?w\s+([^|\\]*)(?:\|[^\\]*)?\\\+?w\*/g, "$1")
    .replace(/\\[+a-z]+\d?\*?/g, "");
  text = [...text].map((c) => punctuation.get(c) ?? c).join("");
  if (script === "latin") {
    text = text
      .replaceAll("æ", "ae")
      .replaceAll("Æ", "Ae")
      .replaceAll("œ", "oe")
      .replaceAll("Œ", "Oe")
      .replace(/[\[\]]/g, "")
      .replaceAll("j", "i")
      .replaceAll("J", "I");
  }
  if (script !== "german") {
    text = text.normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  text = text.replace(/\s+/g, " ").trim();
  const allowed =
    script === "german" ? /^[\x20-\x7eäöüÄÖÜß]*$/ : /^[\x20-\x7e]*$/;
  if (!allowed.test(text) || /[\\|{}[\]]/.test(text)) {
    throw new Error(`unexpected characters in: ${text.slice(0, 100)}`);
  }
  return text;
}

function convert(source, chapterLabel, script) {
  const chapters = [];
  let verse = null;
  const flush = () => {
    if (verse == null) return;
    const text = clean(verse.text, script);
    if (text !== "") {
      chapters.at(-1).paragraphs.push(`${verse.ref}. ${text}`);
    }
    verse = null;
  };
  for (const line of source.replaceAll("\r\n", "\n").split("\n")) {
    const match = /^\\(\w+)\s*(.*)$/.exec(line.trim());
    if (match == null) {
      if (line.trim() !== "") throw new Error(`unexpected line: ${line}`);
      continue;
    }
    const [, marker, value] = match;
    if (marker === "c") {
      flush();
      const n = Number(value);
      if (n !== chapters.length + 1) throw new Error(`chapter ${value}`);
      chapters.push({ title: `${chapterLabel} ${n}`, paragraphs: [] });
    } else if (marker === "v") {
      flush();
      const v = /^(\d+(?:-\d+)?)\s*(.*)$/.exec(value);
      if (v == null) throw new Error(`verse: ${line}`);
      verse = { ref: v[1], text: v[2] };
    } else if (continuations.test(marker)) {
      if (verse != null) verse.text += ` ${value}`;
    } else if (!ignored.test(marker)) {
      throw new Error(`unexpected marker: ${line}`);
    }
  }
  flush();
  return chapters;
}

for (const edition of editions) {
  for (const gospel of gospels) {
    const id = edition.id(gospel);
    const file = join(
      sources,
      edition.archive,
      `${gospel.code}${edition.archive}.usfm`,
    );
    const chapters = convert(
      readFileSync(file, "utf8"),
      edition.chapter,
      edition.script,
    );
    if (chapters.length !== gospel.chapters) {
      throw new Error(`${id}: ${chapters.length} chapters`);
    }
    const path = join(textsDir, `${id}.md`);
    const { meta } = splitFrontMatter(readFileSync(path, "utf8"), id);
    const next = {
      ...meta,
      numberedVerses: true,
      source: `https://ebible.org/Scriptures/${edition.archive}_usfm.zip`,
      ...(edition.edition && {
        author: edition.edition,
        edition: edition.edition,
      }),
    };
    writeFileSync(path, renderText(next, chapters));
    const verses = chapters.reduce((n, c) => n + c.paragraphs.length, 0);
    console.log(`${id}: ${chapters.length} chapters, ${verses} verses`);
  }
}
