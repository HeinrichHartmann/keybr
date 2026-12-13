// Converts Latin texts into the book JSON format of keybr-content-books (a
// list of [chapter title, [paragraphs]]) and into the word frequency
// dictionary used to build the Latin phonetic model.
//
// Sources (public domain):
//   Caesar, De bello Gallico, books I-IV:  Project Gutenberg ebook #218
//   Caesar, De bello Gallico, books V-VIII: Project Gutenberg ebook #18837
//   Ovid, Metamorphoses, books I-XV:        https://www.thelatinlibrary.com/ovid/ovid.met1.shtml ... met15
//
// Usage: node scripts/books-latin.mjs <input-dir> <books-output-dir> <dictionary.csv>
//   input-dir holds g218.txt, g18837.txt and ov1.html ... ov15.html.
//
// Output: la-caesar-de-bello-gallico.json, la-ovid-metamorphoses.json and the
// dictionary CSV (word,count; lower case). Text is made easy to type on any
// layout: plain ASCII, no macrons or diaeresis, j written as i (classical
// spelling, as in the Latin alphabet used by the language definition).

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [inDir, outDir, dictionaryPath] = process.argv.slice(2);
const roman = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
  "XIII",
  "XIV",
  "XV",
];

function tidy(s) {
  let out = s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[‘’′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[—–]/g, " - ")
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "Ae")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "Oe")
    .replace(/j/g, "i")
    .replace(/J/g, "I")
    .replace(/[[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!/^[\x20-\x7e]*$/.test(out)) {
    const bad = [...out].filter((c) => !/^[\x20-\x7e]$/.test(c));
    throw new Error(
      `unexpected characters ${JSON.stringify(bad)} in: ${out.slice(0, 80)}`,
    );
  }
  return out;
}

function gutenbergBody(file) {
  const text = readFileSync(join(inDir, file), "utf-8").replaceAll(
    "\r\n",
    "\n",
  );
  const a = text.indexOf("\n", text.indexOf("*** START OF"));
  // The footer starts at the END marker or at an "End of Project Gutenberg" line.
  const ends = [
    text.indexOf("*** END OF"),
    text.search(/^End of (the )?Project Gutenberg/im),
  ].filter((i) => i > a);
  return text.slice(a, Math.min(...ends));
}

function caesar() {
  const chapters = [];
  // Books I-IV: "... COMMENTARIUS PRIMUS" headings, paragraphs separated by blank lines.
  const first = gutenbergBody("g218.txt");
  const headings = /C\. IULI CAESARIS DE BELLO GALLICO COMMENTARIUS \w+\n/g;
  const parts = first.split(headings);
  parts.shift();
  parts.forEach((part, i) =>
    chapters.push([`Liber ${roman[i]}`, paragraphs(part)]),
  );
  // Books V-VIII: "Liber V" headings, numbered sections.
  const second = gutenbergBody("g18837.txt");
  const books = second.split(/^Liber (V|VI|VII|VIII)\s*$/m);
  books.shift();
  for (let i = 0; i < books.length; i += 2) {
    const body = books[i + 1]
      .replace(/^Gaius Iulius Caesar\s*$/gm, "")
      .replace(/^(post|ante) \d+\s*$/gm, "")
      .replace(/^\s*\d+\s*$/gm, "");
    chapters.push([`Liber ${books[i]}`, paragraphs(body)]);
  }
  if (chapters.length !== 8) {
    throw new Error(`Caesar: ${chapters.length} books`);
  }
  return chapters;
}

function paragraphs(text) {
  const out = [];
  for (const block of text.split(/\n\s*\n/)) {
    const p = tidy(block);
    if (p === "") {
      continue;
    }
    if (p.length < 40 && out.length > 0) {
      out[out.length - 1] += " " + p;
    } else {
      out.push(p);
    }
  }
  return out;
}

function ovid() {
  const chapters = [];
  for (let i = 1; i <= 15; i++) {
    const html = readFileSync(join(inDir, `ov${i}.html`), "latin1");
    const body = html.slice(html.search(/<\/p>/i));
    const lines = body
      .replace(/<FONT[^>]*>\s*\d+\s*<\/FONT>/gi, "")
      .replace(/<A [^>]*>.*?<\/A>/gis, "")
      .split(/<BR>/i)
      .map((l) =>
        l
          .replace(/<[^>]+>/g, " ")
          .replace(/&nbsp;/g, " ")
          .replace(/&[a-z]+;/g, " ")
          .replace(/\s+\d+\s*$/, "")
          .trim(),
      )
      .filter(
        (l) =>
          l !== "" &&
          !/^(The Latin Library|The Classics Page|Ovid|Christopher Francese|Return to)/i.test(
            l,
          ),
      );
    const paras = [];
    let current = "";
    for (const line of lines) {
      current += (current === "" ? "" : " ") + tidy(line);
      if (current.length >= 300) {
        paras.push(current);
        current = "";
      }
    }
    if (current !== "") {
      if (current.length < 40 && paras.length > 0) {
        paras[paras.length - 1] += " " + current;
      } else {
        paras.push(current);
      }
    }
    chapters.push([`Liber ${roman[i - 1]}`, paras]);
  }
  return chapters;
}

function dictionary(books) {
  const counts = new Map();
  for (const chapters of books) {
    for (const [, paras] of chapters) {
      for (const p of paras) {
        for (const w of p.toLowerCase().match(/[a-z]+/g) ?? []) {
          if (w.length >= 2) {
            counts.set(w, (counts.get(w) ?? 0) + 1);
          }
        }
      }
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const books = {
  "la-caesar-de-bello-gallico": caesar(),
  "la-ovid-metamorphoses": ovid(),
};
for (const [name, chapters] of Object.entries(books)) {
  const paras = chapters.reduce((n, [, p]) => n + p.length, 0);
  const chars = chapters.reduce((n, [, p]) => n + p.join("").length, 0);
  console.log(
    `${name}: ${chapters.length} chapters, ${paras} paragraphs, ${chars} characters`,
  );
  if (chapters.some(([, p]) => p.length === 0)) {
    throw new Error(`${name}: empty chapter`);
  }
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify(chapters));
}
const dict = dictionary(Object.values(books));
console.log(
  `dictionary: ${dict.length} words, top: ${dict
    .slice(0, 8)
    .map(([w, c]) => `${w}=${c}`)
    .join(" ")}`,
);
writeFileSync(dictionaryPath, dict.map(([w, c]) => `${w},${c}\n`).join(""));
