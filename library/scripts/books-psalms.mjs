// Extract the PSA USFM file from each edition's archive, then run:
// node scripts/books-psalms.mjs <eng-web PSA> <deu1912 PSA> <latVUC PSA>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderText, textsDir } from "../../packages/static-site/scripts/texts.js";

const editions = [
  ["en", "The Psalms", "World English Bible Classic", "eng-web", "Psalm", 2461],
  ["de", "Die Psalmen", "Lutherbibel 1912", "deu1912", "Psalm", 2461],
  [
    "la",
    "Liber Psalmorum",
    "Vulgata Clementina (1598)",
    "latVUC",
    "Psalmus",
    2527,
  ],
];

function germanOpening(text, psalm) {
  // Luther prints the superscription inline. In 18 it ends with a colon;
  // in 88 it contains two sentences.
  if (psalm === 18) return text.replace(/^Ein Psalm, .*?und sprach: /u, "");
  if (psalm === 88)
    return text.replace(
      /^Ein Psalmlied [^.]+\. Eine Unterweisung [^.]+\. /u,
      "",
    );
  return text.replace(
    /^(?:(?:Ein(?:e)? (?:Psalm(?:lied)?|Gebet|gülden Kleinod|Unterweisung|Brautlied|Lied|Loblied|Dankpsalm|Lob)|Die Unschuld Davids|Auf der Gittith)\b[^.]*|Des Salomo|Davids)\. /u,
    "",
  );
}

function psalms(source, chapterLabel, expectedVerses, language) {
  const chapters = [];
  let verses;
  let count = 0;
  const text = source
    .replace(/\\f\s+[\s\S]*?\\f\*/g, "")
    .replace(/\\\+?w ([^|\\]+)\|[^\\]*\\\+?w\*/g, "$1")
    .replace(
      /\\it (Aleph|Beth|Ghimel|Daleth|He|Vau|Zain|Heth|Teth|Jod|Caph|Lamed|Mem|Nun|Samech|Ain|Phe|Sade|Coph|Res|Sin|Tau)\\it\*\s*/g,
      "",
    )
    .replace(/\\qs(?:\*| )/g, "");
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const [, marker, value = ""] = /^\\(\w+)(?:\s+(.*))?$/.exec(line) ?? [];
    if (!marker || value.includes("\\"))
      throw new Error(`Unexpected USFM: ${line}`);
    if (marker === "c") {
      if (Number(value) !== chapters.length + 1)
        throw new Error(`Unexpected psalm ${value}`);
      verses = [];
      chapters.push({ title: `${chapterLabel} ${value}`, paragraphs: verses });
    } else if (marker === "v") {
      const verse = /^(\d+)\s+(.+)$/.exec(value);
      if (!verse || Number(verse[1]) !== verses.length + 1)
        throw new Error(`Unexpected verse: ${line}`);
      verses.push(
        `${verse[1]}. ${language === "de" && verse[1] === "1" ? germanOpening(verse[2], chapters.length) : verse[2]}`,
      );
      count++;
    } else if (/^q[12]$/.test(marker) && value) {
      verses[verses.length - 1] += `\n${value}`;
    } else if (
      !/^(?:id|ide|h|toc[123]|mt[12]|cl|ms1|d|q[12]|b|p)$/.test(marker)
    ) {
      throw new Error(`Unexpected marker: ${line}`);
    }
  }
  if (chapters.length !== 150 || count !== expectedVerses)
    throw new Error(
      `Incomplete Psalter: ${chapters.length} psalms, ${count} verses`,
    );
  if (language === "la") {
    // This edition encloses the psalm body in brackets after its title,
    // which can itself occupy numbered verses. Keep the body verse numbers.
    for (const chapter of chapters) {
      const start = chapter.paragraphs.findIndex((line) => line.includes("["));
      if (start < 0) throw new Error(`Missing body in ${chapter.title}`);
      chapter.paragraphs = chapter.paragraphs
        .slice(start)
        .map((line, i) =>
          (i === 0 ? line.replace(/^(\d+\. ).*?\[/u, "$1") : line)
            .replaceAll("[", "")
            .replaceAll("]", ""),
        );
    }
  }
  return chapters;
}

for (const [
  index,
  [language, title, edition, archive, label, count],
] of editions.entries()) {
  const chapters = psalms(
    readFileSync(process.argv[index + 2], "utf8"),
    label,
    count,
    language,
  );
  const meta = {
    id: `${language}-psalms`,
    title,
    language,
    author: edition,
    edition,
    collection: "bible/old-testament",
    work: "bible/psalms",
    numberedVerses: true,
    ...(language === "en" && { lineBreaks: "preserve" }),
    source: `https://ebible.org/Scriptures/${archive}_usfm.zip`,
    ...(language !== "en" && { cover: "en-psalms" }),
  };
  writeFileSync(join(textsDir, `${meta.id}.md`), renderText(meta, chapters));
}
