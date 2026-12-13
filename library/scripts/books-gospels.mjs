// Converts the four gospels from the eBible.org USFM sources in
// library/sources/bible/ (run `make fetch` first) into library/texts/*.md:
// paragraphs of verses, one verse per line, with the verse range as reference
// (`numberedVerses`, `lineBreaks: preserve`).
//
//   English  World English Bible      eng-web   en-matthew ... en-john
//   German   Lutherbibel 1912         deu1912   de-matthew ... de-john
//   Latin    Vulgata Clementina 1598  latVUC    la-vulgate-matthaeus ...
//
// Usage: node library/scripts/books-gospels.mjs
//
// Only the English source has paragraph markers (the German and Latin ones
// have one per chapter), so the paragraph starts of the English text, by
// chapter and verse, are used for all three editions. Short paragraphs are
// merged with the next one and long ones are split between verses. Text that
// continues after a paragraph or poetry marker stays with its verse. Footnotes, cross references,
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

const ignored =
  /^(id|ide|h|toc[123]|mt\d?|ms\d?|mr|s\d?|sr|r|d|cl|cp|b|rem|sp)$/;
const continuations =
  /^(p|m|mi|nb|pi\d?|q\d?|qa|qc|qm\d?|li\d?|pmo|pm|pmc|pmr|qr|cls)$/;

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

function convert(source, script) {
  const chapters = [];
  let verse = null;
  let paragraph = false;
  const flush = () => {
    if (verse == null) return;
    const text = clean(verse.text, script);
    if (text !== "") {
      chapters.at(-1).verses.push({ ...verse, text });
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
      chapters.push({ number: n, verses: [] });
      paragraph = true;
    } else if (marker === "v") {
      flush();
      const v = /^(\d+(?:-\d+)?)\s*(.*)$/.exec(value);
      if (v == null) throw new Error(`verse: ${line}`);
      const [start, end = start] = v[1].split("-").map(Number);
      verse = { start, end, text: v[2], paragraph };
      paragraph = false;
    } else if (continuations.test(marker)) {
      if (/^(p|m|mi|nb|pi\d?|pmo|pm|pmc|pmr)$/.test(marker)) paragraph = true;
      if (verse != null) verse.text += ` ${value}`;
    } else if (!ignored.test(marker)) {
      throw new Error(`unexpected marker: ${line}`);
    }
  }
  flush();
  return chapters;
}

// Line and passage sizes like the Psalms, which have lines of about 40
// characters and passages of up to five lines.
const lineTarget = 60;
const lineMaximum = 75;
const minimumLines = 3;
const maximumLines = 6;

/** Splits a verse into sense lines at punctuation, or else between words. */
export function senseLines(text) {
  const parts = text.split(/(?<=[,;:.?!])\s+/);
  const lines = [];
  let line = "";
  const push = (part) => {
    if (line !== "" && line.length + 1 + part.length > lineTarget) {
      lines.push(line);
      line = part;
    } else {
      line = line === "" ? part : `${line} ${part}`;
    }
  };
  for (const part of parts) {
    if (part.length <= lineMaximum) {
      push(part);
      continue;
    }
    // A long clause: break it between words.
    let chunk = "";
    for (const word of part.split(" ")) {
      if (chunk !== "" && chunk.length + 1 + word.length > lineTarget) {
        push(chunk);
        chunk = word;
      } else {
        chunk = chunk === "" ? word : `${chunk} ${word}`;
      }
    }
    if (chunk !== "") push(chunk);
  }
  if (line !== "") lines.push(line);
  return lines;
}

/** Chapter number -> verse numbers where the English text starts a paragraph. */
function paragraphStarts(chapters) {
  return new Map(
    chapters.map((c) => [
      c.number,
      c.verses.filter((v) => v.paragraph).map((v) => v.start),
    ]),
  );
}

function group(chapters, starts, chapterLabel) {
  return chapters.map(({ number, verses }) => {
    const breaks = starts.get(number) ?? [];
    const groups = [];
    let current = [];
    const count = (g) => g.reduce((n, v) => n + v.lines.length, 0);
    let previousEnd = 0;
    // A verse longer than a passage is split into passages of its own.
    const parts = verses.flatMap((verse) => {
      const lines = senseLines(verse.text);
      const chunks = [];
      for (let i = 0; i < lines.length; i += maximumLines) {
        chunks.push({ ...verse, lines: lines.slice(i, i + maximumLines) });
      }
      return chunks.map((chunk, i) => ({ ...chunk, continued: i > 0 }));
    });
    for (const verse of parts) {
      const { lines } = verse;
      const begins =
        !verse.continued &&
        breaks.some((b) => b > previousEnd && b <= verse.start);
      if (
        current.length > 0 &&
        ((begins && count(current) >= minimumLines) ||
          count(current) + lines.length > maximumLines)
      ) {
        groups.push(current);
        current = [];
      }
      current.push(verse);
      previousEnd = verse.end;
    }
    if (current.length > 0) {
      // A short last passage joins the previous one if that stays small.
      const last = groups.at(-1);
      if (
        last != null &&
        count(current) < minimumLines &&
        count(last) + count(current) <= maximumLines
      ) {
        last.push(...current);
      } else {
        groups.push(current);
      }
    }
    return {
      title: `${chapterLabel} ${number}`,
      paragraphs: groups.map((vs) => {
        const first = vs[0].start;
        const last = vs.at(-1).end;
        const ref = first === last ? `${first}` : `${first}-${last}`;
        return `${ref}. ${vs.flatMap((v) => v.lines).join("\n")}`;
      }),
    };
  });
}

function read(edition, gospel) {
  const file = join(
    sources,
    edition.archive,
    `${gospel.code}${edition.archive}.usfm`,
  );
  return convert(readFileSync(file, "utf8"), edition.script);
}

for (const gospel of gospels) {
  const starts = paragraphStarts(read(editions[0], gospel));
  for (const edition of editions) {
    const id = edition.id(gospel);
    const chapters = group(read(edition, gospel), starts, edition.chapter);
    if (chapters.length !== gospel.chapters) {
      throw new Error(`${id}: ${chapters.length} chapters`);
    }
    const path = join(textsDir, `${id}.md`);
    const { meta } = splitFrontMatter(readFileSync(path, "utf8"), id);
    const next = {
      ...meta,
      work: `bible/${gospel.name}`,
      numberedVerses: true,
      lineBreaks: "preserve",
      source: `https://ebible.org/Scriptures/${edition.archive}_usfm.zip`,
      ...(edition.edition && {
        author: edition.edition,
        edition: edition.edition,
      }),
    };
    writeFileSync(path, renderText(next, chapters));
    const count = chapters.reduce((n, c) => n + c.paragraphs.length, 0);
    console.log(`${id}: ${chapters.length} chapters, ${count} paragraphs`);
  }
}
