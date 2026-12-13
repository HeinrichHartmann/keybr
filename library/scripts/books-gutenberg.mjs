// Converts public-domain Project Gutenberg plain texts into the book JSON
// format of keybr-content-books: a list of [chapter title, [paragraphs]].
//
// Usage:
//   node scripts/books-gutenberg.mjs <input-dir> <output-dir> [book-id...]
//
// <input-dir> holds the downloaded texts as pg<N>.txt, where N is the
// Gutenberg ebook number (https://www.gutenberg.org/cache/epub/N/pgN.txt).
// <output-dir> receives <book-id>.json, for example en-peter-pan.json (copy
// them to packages/keybr-content-books/lib/data/). Without book ids all books
// below are converted. Every book is described by one entry in `books`:
//
//   en-wizard-of-oz         ebook #55     L. Frank Baum
//   en-peter-pan            ebook #16     J. M. Barrie
//   en-wind-in-the-willows  ebook #289    Kenneth Grahame
//   en-looking-glass        ebook #12     Lewis Carroll
//   en-treasure-island      ebook #120    Robert Louis Stevenson
//   en-gospel-of-buddha     ebook #35895  Paul Carus
//   en-tao-te-ching         ebook #216    Lao-Tse, translated by James Legge
//   en-meditations          ebook #2680   Marcus Aurelius, translated by
//                                         Meric Casaubon (1634)
//
// What is removed: the Gutenberg header and footer, tables of contents,
// dedications, prefaces, introductions and notes (only the main text is
// kept), illustration markers, verse and section numbers, "THE END", and all
// headings that are not chapters. What is changed to make the text easy to
// type: line breaks inside a paragraph become spaces, curly quotes become
// straight quotes, dashes become " - ", underscores (italics) vanish,
// accented letters become plain ASCII, a dash at the start of a paragraph
// (a speech continued after an interruption) becomes "...", and "* * *" separators end a
// paragraph. Paragraphs shorter than 40 characters are merged with the
// following paragraph of the same chapter. Any character that is still not
// ASCII is an error, and so is a chapter or size count outside the expected
// range, so a changed source text fails loudly.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MIN_PARAGRAPH = 40;

const roman = "[IVXLC]+";

/** Splits text into blocks separated by blank lines or `* * *` lines. */
function toBlocks(text) {
  return text
    .split(/\n\s*\n|\n[ \t]*\*(?:[ \t]+\*)+[ \t]*\n/)
    .map((b) => b.replace(/^\n+|\s+$/g, ""))
    .filter((b) => b.trim() !== "");
}

/**
 * Generic chapter splitter. `heading(block, nextBlock)` returns
 * `{ title, consumed }` for a block that starts a chapter (`consumed` is the
 * number of following blocks that belong to the heading), or null.
 * Blocks before the first heading are dropped. `paragraph(block)` returns the
 * paragraph text of an ordinary block, or null to drop it.
 */
function split(blocks, heading, paragraph = (b) => b) {
  const chapters = [];
  for (let i = 0; i < blocks.length; i++) {
    const h = heading(blocks[i], blocks[i + 1]);
    if (h != null) {
      chapters.push([h.title, []]);
      i += h.consumed ?? 0;
    } else if (chapters.length > 0) {
      const p = paragraph(blocks[i]);
      if (p != null) {
        chapters.at(-1)[1].push(p);
      }
    }
  }
  return chapters;
}

const smallWords = new Set([
  "a",
  "an",
  "and",
  "at",
  "by",
  "for",
  "from",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

function titleCase(s) {
  if (s !== s.toUpperCase()) {
    return s;
  }
  return s
    .toLowerCase()
    .replace(/(^|[\s"(-])([a-z]+)/g, (m, pre, word, offset) =>
      offset > 0 && smallWords.has(word)
        ? m
        : pre + word[0].toUpperCase() + word.slice(1),
    );
}

const asciiTable = {
  "‘": "'",
  "’": "'",
  "‚": "'",
  "“": '"',
  "”": '"',
  "„": '"',
  "——": " - ",
  "—": " - ",
  "–": " - ",
  "…": "...",
  " ": " ",
  "æ": "ae",
  "Æ": "Ae",
  "œ": "oe",
  "Œ": "Oe",
  "ß": "ss",
  "′": "'",
  "″": '"',
  "°": "o",
};

const greek = {
  α: "a",
  β: "b",
  γ: "g",
  δ: "d",
  ε: "e",
  ζ: "z",
  η: "e",
  θ: "th",
  ι: "i",
  κ: "k",
  λ: "l",
  μ: "m",
  ν: "n",
  ξ: "x",
  ο: "o",
  π: "p",
  ρ: "r",
  σ: "s",
  ς: "s",
  τ: "t",
  υ: "u",
  φ: "ph",
  χ: "ch",
  ψ: "ps",
  ω: "o",
};

/** Makes a string plain ASCII, or throws on leftovers. */
function toAscii(s) {
  let r = s;
  for (const [from, to] of Object.entries(asciiTable)) {
    r = r.replaceAll(from, to);
  }
  // Greek words (Meditations) are transliterated, accents are stripped.
  r = r.normalize("NFD").replace(/[̀-ͯ]/g, "");
  r = r.replace(/[α-ω]/gi, (c) => {
    const g = greek[c.toLowerCase()] ?? c;
    return c === c.toLowerCase() ? g : g.toUpperCase();
  });
  const bad = /[^\x20-\x7e\n\t]/.exec(r);
  if (bad != null) {
    throw new Error(
      `non-ASCII character U+${bad[0].codePointAt(0).toString(16)} in: ${r.slice(Math.max(0, bad.index - 30), bad.index + 30)}`,
    );
  }
  return r;
}

function clean(s) {
  return toAscii(s)
    .replace(/\[Illustration[^\]]*\]/gs, "")
    .replace(/\[\d+\]/g, "")
    .replace(/\s*--\s*/g, " - ")
    .replace(/_/g, "")
    .replace(/\s+/g, " ")
    .replace(/ - (?=["']( |$))/g, "-")
    .replace(/^(["']?) - /, "$1...")
    .trim();
}

/** Cleans a title: no trailing period, title case for upper-case titles. */
function cleanTitle(s) {
  return titleCase(clean(s).replace(/\.$/, "")).replace(
    "Brahmas Request", // the source has "BRAHMAS" (without apostrophe)
    "Brahma's Request",
  );
}

/** Drops empty chapters and merges short paragraphs into the next one. */
function finish(chapters) {
  const result = [];
  for (const [title, raw] of chapters) {
    const paragraphs = [];
    let carry = "";
    for (const p of raw.map(clean).filter((p) => p !== "")) {
      carry = carry === "" ? p : carry + " " + p;
      if (carry.length >= MIN_PARAGRAPH) {
        paragraphs.push(carry);
        carry = "";
      }
    }
    if (carry !== "") {
      if (paragraphs.length > 0) {
        paragraphs[paragraphs.length - 1] += " " + carry;
      } else {
        paragraphs.push(carry);
      }
    }
    if (paragraphs.length > 0) {
      result.push([cleanTitle(title), paragraphs]);
    }
  }
  return result;
}

/** Cuts the text between the Gutenberg markers and the given start/end. */
function body(text, startRe, endRe) {
  const s = text.search(/^\*\*\* START OF .*$/m);
  const e = text.search(/^\*\*\* END OF .*$/m);
  if (s < 0 || e < 0) {
    throw new Error("Gutenberg markers not found");
  }
  let t = text.slice(text.indexOf("\n", s) + 1, e);
  if (startRe != null) {
    const m = startRe.exec(t);
    if (m == null) {
      throw new Error(`start ${startRe} not found`);
    }
    t = t.slice(m.index);
  }
  if (endRe != null) {
    const m = endRe.exec(t);
    if (m == null) {
      throw new Error(`end ${endRe} not found`);
    }
    t = t.slice(0, m.index);
  }
  return t.replace(/^[ \t]*(?:\*[ \t]*){2,}$/gm, "\n");
}

const isTheEnd = (b) => /^\s*THE END\.?\s*$/.test(b);

const books = {
  "en-wizard-of-oz": {
    ebook: 55,
    chapters: [24, 24],
    chars: [190000, 215000],
    convert(text) {
      const t = body(text, /^Chapter I\n/m);
      return split(
        toBlocks(t),
        (b) => {
          const m = /^Chapter [IVXL]+\n([^\n]+)$/.exec(b);
          return m && { title: m[1] };
        },
        (b) => (isTheEnd(b) ? null : b),
      );
    },
  },
  "en-peter-pan": {
    ebook: 16,
    chapters: [17, 17],
    chars: [238000, 265000],
    convert(text) {
      const t = body(text, /^Chapter I\.\nPETER/m);
      return split(
        toBlocks(t),
        (b) => {
          const m = /^Chapter [IVXL]+\.\n([^\n]+)$/.exec(b);
          return m && { title: m[1] };
        },
        (b) => (isTheEnd(b) ? null : b),
      );
    },
  },
  "en-wind-in-the-willows": {
    ebook: 289,
    chapters: [12, 12],
    chars: [305000, 340000],
    convert(text) {
      const t = body(text, /^I\.\nTHE RIVER BANK/m);
      return split(
        toBlocks(t),
        (b) => {
          const m = /^[IVXL]+\.\n([^\n]+)$/.exec(b);
          return m && { title: m[1] };
        },
        (b) => (isTheEnd(b) ? null : b),
      );
    },
  },
  "en-looking-glass": {
    ebook: 12,
    chapters: [12, 12],
    chars: [148000, 168000],
    convert(text) {
      const t = body(text, /^CHAPTER I\.\nLooking-Glass/m);
      return split(
        toBlocks(t),
        (b) => {
          const m = /^CHAPTER [IVXL]+\.\n([^\n]+)$/.exec(b);
          return m && { title: m[1] };
        },
        (b) => (isTheEnd(b) ? null : b),
      );
    },
  },
  "en-treasure-island": {
    ebook: 120,
    chapters: [34, 34],
    chars: [335000, 375000],
    convert(text) {
      // Parts ("PART ONE--The Old Buccaneer") are not chapters and are dropped.
      const t = body(text, /^PART ONE--/m);
      return split(
        toBlocks(t),
        (b) => {
          const m = /^[IVXL]+\n([^\n]+)$/.exec(b);
          return m && { title: m[1] };
        },
        // One footnote ("*The mutineers were soon only eight...") is dropped
        // together with its marker.
        (b) =>
          isTheEnd(b) || /^PART [A-Z]+--/.test(b) || b.startsWith("*")
            ? null
            : b.replace(/\s*\*$/, ""),
      );
    },
  },
  "en-gospel-of-buddha": {
    ebook: 35895,
    chapters: [100, 100],
    chars: [350000, 392000],
    convert(text) {
      // Main text only: from chapter I of the Introduction to the "Table of
      // Reference". The preface, table of reference, glossary, index and notes
      // on the illustrations are dropped. Each verse ends with its number
      // right-aligned (removed); the part titles in capital letters ("THE LAST
      // DAYS.") are dropped.
      const t = body(text, /^I\.$/m, /^TABLE OF REFERENCE\.$/m);
      const heading = (b, next) => {
        if (new RegExp(`^${roman}\\.?$`).test(b) && next != null) {
          return { title: next, consumed: 1 };
        }
        const m = new RegExp(`^${roman}\\. (.+)$`).exec(b);
        return m && { title: m[1] };
      };
      return split(toBlocks(t), heading, (b) => {
        const p = b.replace(/[ \t]{2,}\d+$/, "");
        return p === p.toUpperCase() ? null : p;
      });
    },
  },
  "en-tao-te-ching": {
    ebook: 216,
    chapters: [81, 81],
    chars: [53000, 60000],
    convert(text) {
      // The Gutenberg text holds only Legge's translation: 81 numbered
      // chapters in two parts, with numbered paragraphs and some verse
      // renderings, and no notes or commentary. Chapter numbers (also the
      // paragraph numbers) are removed; chapters are titled "Chapter N".
      const t = body(text, /^Ch\. 1\. /m);
      let n = 0; // the current chapter number
      let p = 0; // the last paragraph number seen in the current chapter
      const chapters = [];
      for (const b of toBlocks(t.replace(/^Ch\. /, ""))) {
        if (/^PART (1|II)\.$/.test(b)) {
          continue;
        }
        const k = /^(\d+)\.(?:\s|$)/.exec(b)?.[1];
        // A chapter starts with "N. 1. text", or with "N. text" or "N." when
        // N cannot be the next paragraph number of the current chapter.
        const start =
          k != null &&
          Number(k) === n + 1 &&
          (/^\d+\.\s+1\.\s/.test(b) || Number(k) !== p + 1);
        if (start) {
          n++;
          p = 0;
          chapters.push([`Chapter ${n}`, []]);
        }
        if (start) {
          p = /^\d+\.\s+1\.\s/.test(b) ? 1 : 0;
        } else if (k != null) {
          p = Number(k);
        }
        const text = b.replace(/^\d+\.\s+(1\.\s+)?/, "").replace(/^\d+\.$/, "");
        if (text !== "") {
          chapters.at(-1)[1].push(text);
        }
      }
      return chapters;
    },
  },
  "en-meditations": {
    ebook: 2680,
    chapters: [12, 12],
    chars: [295000, 330000],
    convert(text) {
      // Casaubon's 1634 translation. From "THE FIRST BOOK" to the "APPENDIX"
      // (letters of Fronto with footnotes). The introduction, appendix and
      // notes are dropped. Section numbers are Roman numerals at the start of
      // each section (removed). Greek words are transliterated.
      const t = body(text, /^THE FIRST BOOK$/m, /^APPENDIX$/m);
      const ordinals = [
        "FIRST",
        "SECOND",
        "THIRD",
        "FOURTH",
        "FIFTH",
        "SIXTH",
        "SEVENTH",
        "EIGHTH",
        "NINTH",
        "TENTH",
        "ELEVENTH",
        "TWELFTH",
      ];
      return split(
        toBlocks(t),
        (b) => {
          const m = /^THE ([A-Z]+) BOOK$/.exec(b);
          const i = m == null ? -1 : ordinals.indexOf(m[1]);
          return i < 0 ? null : { title: `Book ${i + 1}` };
        },
        (b) => b.replace(new RegExp(`^${roman}\\.\\s+`), ""),
      );
    },
  },
};

const [inputDir, outputDir, ...ids] = process.argv.slice(2);
if (inputDir == null || outputDir == null) {
  console.error(
    "usage: node books-gutenberg.mjs <input-dir> <output-dir> [book-id...]",
  );
  process.exit(2);
}
for (const id of ids.length > 0 ? ids : Object.keys(books)) {
  const book = books[id];
  if (book == null) {
    throw new Error(`unknown book ${id}`);
  }
  const text = readFileSync(
    join(inputDir, `pg${book.ebook}.txt`),
    "utf-8",
  ).replaceAll("\r\n", "\n");
  const chapters = finish(book.convert(text));
  const paragraphs = chapters.reduce((n, [, p]) => n + p.length, 0);
  const chars = chapters.reduce(
    (n, [, p]) => n + p.reduce((m, s) => m + s.length, 0),
    0,
  );
  const [minCh, maxCh] = book.chapters;
  const [minChars, maxChars] = book.chars;
  console.log(
    `${id} (#${book.ebook}): ${chapters.length} chapters, ${paragraphs} paragraphs, ${chars} characters`,
  );
  if (
    chapters.length < minCh ||
    chapters.length > maxCh ||
    chars < minChars ||
    chars > maxChars
  ) {
    throw new Error(`${id}: unexpected result (see counts above)`);
  }
  for (const [title, ps] of chapters) {
    for (const p of ps) {
      if (/[[\]*]|CHAPTER|Illustration/.test(p) || p.length < 20) {
        console.warn(`${id}: suspicious paragraph in "${title}": ${p}`);
      }
    }
  }
  writeFileSync(join(outputDir, `${id}.json`), JSON.stringify(chapters));
  const all = chapters.flatMap(([, p]) => p);
  for (const k of [0.1, 0.5, 0.9]) {
    console.log("   > " + all[Math.floor(all.length * k)].slice(0, 200));
  }
}
