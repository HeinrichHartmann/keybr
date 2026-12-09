// Converts Latin texts from The Latin Library (public domain) into Markdown
// text sources in packages/static-site/texts/ (see build-books.js).
//
// Usage: node scripts/books-latin-library.mjs <input-dir> <texts-dir> [dictionary-words.txt]
//   input-dir holds the downloaded pages, named like the URL path with "/"
//   replaced by "_" (for example cicero_senectute.shtml, vergil_aen1.shtml).
//
// Text is made easy to type on any layout: plain ASCII, no macrons, j and
// u/v as in the source (the Latin Library uses v and i), "ae" for the ligature.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [inDir, outDir] = process.argv.slice(2);
const SITE = "https://www.thelatinlibrary.com";

const entities = {
  "&nbsp;": " ",
  "&nbsp": " ",
  "&amp;": "&",
  "&aelig;": "ae",
  "&AElig;": "Ae",
  "&oelig;": "oe",
  "&OElig;": "Oe",
  "&quot;": '"',
  "&lt;": "<",
  "&gt;": ">",
  "&mdash;": " - ",
  "&ndash;": " - ",
};

function tidy(s) {
  let out = s;
  for (const [k, v] of Object.entries(entities)) {
    out = out.replaceAll(k, v);
  }
  out = out
    .replace(/([A-Z])Ae(?![a-z])/g, "$1AE")
    .replace(/&[a-zA-Z]+;|&#\d+;/g, " ")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[\u00a0\u2000-\u200a\u202f]/g, " ")
    .replace(/[\u00ad\u200b-\u200f\u2028-\u202e\ufeff\u0080-\u009f]/g, "")
    .replace(/[‘’′ʻʼ`]/g, "'")
    .replace(/[“”„″«»]/g, '"')
    .replace(/[—–]/g, " - ")
    .replace(/æ/g, "ae")
    .replace(/Æ/g, "Ae")
    .replace(/œ/g, "oe")
    .replace(/Œ/g, "Oe")
    .replace(/[[\]{}<>*†‡§¶|]/g, "")
    .replace(/(^|\s)[IVXLC]+\.\s*(?=\d)/g, "$1")
    .replace(/\s*\b\d+\b\.?/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/(The )?(Bible|Seneca the Younger|Christian Latin|Latin)?\s*The Latin Library.*$/i, "")
    .trim();
  if (!/^[\x20-\x7e]*$/.test(out)) {
    const bad = [...out].filter((c) => !/^[\x20-\x7e]$/.test(c));
    throw new Error(
      `unexpected characters ${JSON.stringify(bad)} in: ${out.slice(0, 80)}`,
    );
  }
  return out;
}

function page(name) {
  const buffer = readFileSync(join(inDir, name));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    return buffer.toString("latin1");
  }
}

// The page body after the page heading, without navigation and footer.
function body(html) {
  let s = html.slice(Math.max(0, html.search(/<p class="?pagehead|<h1/i)));
  s = s.replace(/^<p class="?pagehead[^>]*>.*?<\/p>/is, "");
  s = s.replace(/^<h1[^>]*>.*?<\/h1>/is, "");
  s = s
    .replace(/<p class="?(margin|internal_navigation)"?>.*?<\/p>/gis, "")
    .replace(/<p class="?smallborder"?>\s*<\/p>/gi, "")
    .replace(/<script.*?<\/script>/gis, "")
    .replace(/<div[^>]*class="?(footer|footnotes?)"?[^>]*>.*$/is, "")
    .replace(/<hr.*$/is, "")
    .replace(/<a [^>]*name=[^>]*>\s*<\/a>/gi, "")
    .replace(/<font[^>]*>\s*\d+\s*<\/font>/gi, " ")
    .replace(/<a [^>]*>(.*?)<\/a>/gis, "$1");
  const end = s.search(/<(div|p)[^>]*class="?(footer|credit|copyright)/i);
  return end > 0 ? s.slice(0, end) : s;
}

function proseParagraphs(html) {
  const parts = body(html).split(/<p[^>]*>/i);
  const out = [];
  for (const part of parts) {
    const text = tidy(
      part
        .replace(/<\/?(br|p)[^>]*>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/^\s*(\[\d+\]|\(\d+\)|\d+\.?)\s+/, "")
        .replace(/\[\s*\d+(\.\d+)*\s*\]/g, " ")
        .replace(/\(\s*\d+(\.\d+)*\s*\)/g, " ")
        // Section numbers such as "I. 1." or "12" at the start.
        .replace(/^\s*[IVXLC]+\.\s+\d+\.\s*/, ""),
    );
    if (text === "") {
      continue;
    }
    if (text.length < 60 && out.length > 0) {
      out[out.length - 1] += " " + text;
    } else {
      out.push(text);
    }
  }
  // Merge very short leftovers, then split long ones at sentence ends.
  return out.flatMap((p) => splitLong(p, 1200));
}

// Pages without paragraph markup: one paragraph per line, short heading lines
// are joined with the following line.
function lineParagraphs(html) {
  const lines = html
    .slice(html.indexOf("MDCCXXVI"))
    .split("\n")
    .map((l) => l.replace(/<[^>]+>/g, " ").trim())
    .map((l) => l.replace(/&nbsp;/g, " ").trim())
    .slice(1)
    .filter(
      (l) =>
        l !== "" &&
        !/^(\[|pp\.|Neo-Latin|The Latin Library|The Classics Homepage)/.test(l),
    );
  const out = [];
  let prefix = "";
  for (const line of lines) {
    const t = tidy(line);
    if (t.length < 40) {
      prefix += (prefix === "" ? "" : " ") + t;
      continue;
    }
    out.push((prefix === "" ? "" : prefix + ". ") + t);
    prefix = "";
  }
  return out.flatMap((p) => splitLong(p, 1200));
}

function splitLong(text, max) {
  if (text.length <= max) {
    return [text];
  }
  const out = [];
  let current = "";
  for (const sentence of text.split(/(?<=[.!?])\s+/)) {
    if (current !== "" && current.length + sentence.length > max) {
      out.push(current);
      current = "";
    }
    current += (current === "" ? "" : " ") + sentence;
  }
  if (current !== "") {
    out.push(current);
  }
  return out;
}

function verseParagraphs(html, size = 320) {
  const lines = body(html)
    .replace(/<font[^>]*>\s*\d+\s*<\/font>/gi, "")
    .split(/<br\s*\/?>/i)
    .map((l) =>
      l
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/^\s*\d+\s+/, "")
        .replace(/\s+\d+\s*$/, "")
        .trim(),
    )
    .filter((l) => l !== "");
  const paras = [];
  let current = "";
  for (const line of lines) {
    const t = tidy(line);
    if (t === "") {
      continue;
    }
    current += (current === "" ? "" : " ") + t;
    if (current.length >= size) {
      paras.push(current);
      current = "";
    }
  }
  if (current !== "") {
    if (current.length < 60 && paras.length > 0) {
      paras[paras.length - 1] += " " + current;
    } else {
      paras.push(current);
    }
  }
  return paras;
}

// Splits a flat list of paragraphs into numbered chapters of about n items.
function chunk(paragraphs, label, n) {
  const count = Math.max(1, Math.round(paragraphs.length / n));
  const size = Math.ceil(paragraphs.length / count);
  const chapters = [];
  for (let i = 0; i < paragraphs.length; i += size) {
    chapters.push([
      `${label} ${chapters.length + 1}`,
      paragraphs.slice(i, i + size),
    ]);
  }
  return chapters;
}

const roman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

const texts = [
  {
    id: "la-cicero-de-senectute",
    title: "De senectute",
    author: "Marcus Tullius Cicero",
    collection: "classics",
    source: `${SITE}/cicero/senectute.shtml`,
    chapters: () => chunk(proseParagraphs(page("cicero_senectute.shtml")), "Pars", 8),
  },
  {
    id: "la-cicero-de-amicitia",
    title: "De amicitia",
    author: "Marcus Tullius Cicero",
    collection: "classics",
    source: `${SITE}/cicero/amic.shtml`,
    chapters: () => chunk(proseParagraphs(page("cicero_amic.shtml")), "Pars", 8),
  },
  {
    id: "la-seneca-de-brevitate-vitae",
    title: "De brevitate vitae",
    author: "Lucius Annaeus Seneca",
    collection: "classics",
    source: `${SITE}/sen/sen.brevita.shtml`,
    chapters: () => chunk(proseParagraphs(page("sen_sen.brevita.shtml")), "Pars", 8),
  },
  {
    id: "la-seneca-epistulae-morales",
    title: "Epistulae morales (Books I-IV)",
    author: "Lucius Annaeus Seneca",
    collection: "classics",
    source: `${SITE}/sen.html`,
    chapters: () => {
      return [1, 2, 3, 4].map((i) => [
        `Liber ${roman[i - 1]}`,
        proseParagraphs(page(`sen_seneca.ep${i}.shtml`)).filter(
          (p) => !/^[IVXLC]+\.\s*SENECA LUCILIO SUO SALUTEM\.?$/.test(p),
        ),
      ]);
    },
  },
  {
    id: "la-sallust-bellum-catilinae",
    title: "Bellum Catilinae",
    author: "Gaius Sallustius Crispus",
    collection: "classics",
    source: `${SITE}/sall.1.html`,
    chapters: () => chunk(proseParagraphs(page("sall.1.html")), "Pars", 8),
  },
  {
    id: "la-caesar-de-bello-civili",
    title: "De bello civili",
    author: "Gaius Iulius Caesar",
    collection: "classics",
    source: `${SITE}/caesar/civil.html`,
    chapters: () =>
      [1, 2, 3].map((i) => [
        `Liber ${roman[i - 1]}`,
        proseParagraphs(page(`caesar_civil_bc${i}.shtml`)),
      ]),
  },
  {
    id: "la-tacitus-germania",
    title: "Germania",
    author: "Publius Cornelius Tacitus",
    collection: "classics",
    source: `${SITE}/tacitus/tac.ger.shtml`,
    chapters: () => chunk(proseParagraphs(page("tacitus_tac.ger.shtml")), "Pars", 8),
  },
  {
    id: "la-vergil-aeneis",
    title: "Aeneis",
    author: "Publius Vergilius Maro",
    collection: "classics",
    source: `${SITE}/verg.html`,
    chapters: () =>
      Array.from({ length: 12 }, (_, i) => [
        `Liber ${roman[i]}`,
        verseParagraphs(page(`vergil_aen${i + 1}.shtml`)),
      ]),
  },
  {
    id: "la-horace-carmina",
    title: "Carmina (Odes)",
    author: "Quintus Horatius Flaccus",
    collection: "classics",
    source: `${SITE}/horace/carm1.shtml`,
    chapters: () =>
      [1, 2, 3, 4].map((i) => [
        `Liber ${roman[i - 1]}`,
        verseParagraphs(page(`horace_carm${i}.shtml`), 260),
      ]),
  },
  {
    id: "la-vulgate-matthaeus",
    title: "Evangelium secundum Matthaeum",
    author: "Vulgata (Hieronymus)",
    collection: "bible/new-testament",
    source: `${SITE}/bible/matthew.shtml`,
    chapters: () => chunk(proseParagraphs(page("bible_matthew.shtml")), "Pars", 6),
  },
  {
    id: "la-vulgate-marcus",
    title: "Evangelium secundum Marcum",
    author: "Vulgata (Hieronymus)",
    collection: "bible/new-testament",
    source: `${SITE}/bible/mark.shtml`,
    chapters: () => chunk(proseParagraphs(page("bible_mark.shtml")), "Pars", 6),
  },
  {
    id: "la-vulgate-lucas",
    title: "Evangelium secundum Lucam",
    author: "Vulgata (Hieronymus)",
    collection: "bible/new-testament",
    source: `${SITE}/bible/luke.shtml`,
    chapters: () => chunk(proseParagraphs(page("bible_luke.shtml")), "Pars", 6),
  },
  {
    id: "la-vulgate-iohannes",
    title: "Evangelium secundum Iohannem",
    author: "Vulgata (Hieronymus)",
    collection: "bible/new-testament",
    source: `${SITE}/bible/john.shtml`,
    chapters: () => chunk(proseParagraphs(page("bible_john.shtml")), "Pars", 6),
  },
  {
    id: "la-newton-principia",
    title: "Principia mathematica (selections)",
    author: "Isaac Newton",
    collection: "science",
    source: `${SITE}/newton.html`,
    chapters: () =>
      ["leges", "regulae", "scholium"].map((n, i) => [
        ["Leges motus", "Regulae philosophandi", "Scholium generale"][i],
        lineParagraphs(page(`newton_${n}.html`)),
      ]),
  },
];

const only = process.argv[4];
for (const t of texts) {
  if (only && t.id !== only) {
    continue;
  }
  const chapters = t.chapters();
  let md = `---\nid: ${t.id}\ntitle: ${t.title}\nlanguage: la\nauthor: ${t.author}\ncollection: ${t.collection}\nsource: ${t.source}\n---\n`;
  for (const [title, paras] of chapters) {
    if (paras.length === 0) {
      throw new Error(`${t.id}: empty chapter ${title}`);
    }
    md += `\n# ${title}\n`;
    for (const p of paras) {
      md += `\n${p}\n`;
    }
  }
  writeFileSync(join(outDir, `${t.id}.md`), md);
  const n = chapters.reduce((a, [, p]) => a + p.length, 0);
  const c = chapters.reduce((a, [, p]) => a + p.join("").length, 0);
  console.log(`${t.id}: ${chapters.length} chapters, ${n} paragraphs, ${c} chars`);
}
