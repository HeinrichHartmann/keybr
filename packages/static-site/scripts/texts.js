// The library source format: one flat Markdown file with YAML front matter per
// book, song or poem, in `library/texts/`. See `library/texts/README.md`.
//
//   ---
//   id: de-goethe-erlkoenig
//   title: Erlkönig
//   ...
//   ---
//
//   # Chapter title
//
//   A paragraph. Its lines are joined by single spaces.
//
// This module parses and renders that format and derives everything that is
// generated from it: the library metadata, the book contents and the covers.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse, stringify } from "yaml";
import { joinParagraph } from "../../keybr-content/lib/books/util.ts";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const textsDir = join(root, "..", "..", "library", "texts");
export const assetsDir = join(root, "..", "keybr-content", "assets");

const keys = [
  "id",
  "title",
  "language",
  "author",
  "edition",
  "collection",
  "work",
  "numberedVerses",
  "lineBreaks",
  "source",
  "credits",
  "cover",
  "order",
  "hidden",
  "includes",
];
const required = ["id", "title", "language", "author", "collection"];
const stringKeys = [
  "id",
  "title",
  "language",
  "author",
  "edition",
  "collection",
  "work",
  "source",
  "credits",
  "cover",
];

/**
 * Splits a source file into its front matter (the parsed YAML) and its body.
 */
export function splitFrontMatter(source, name = "text") {
  const text = source.replace(/^\uFEFF/, "").replaceAll("\r\n", "\n");
  const match = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  if (match == null) {
    throw new Error(`${name}: missing YAML front matter`);
  }
  let meta;
  try {
    meta = parse(match[1]);
  } catch (error) {
    throw new Error(`${name}: invalid front matter: ${error.message}`);
  }
  if (meta == null || typeof meta !== "object" || Array.isArray(meta)) {
    throw new Error(`${name}: the front matter must be a mapping`);
  }
  return { meta, body: text.slice(match[0].length) };
}

function checkMeta(meta, name) {
  for (const key of Object.keys(meta)) {
    if (!keys.includes(key)) {
      throw new Error(`${name}: unknown front matter key "${key}"`);
    }
  }
  for (const key of required) {
    if (meta[key] == null) {
      throw new Error(`${name}: missing front matter key "${key}"`);
    }
  }
  for (const key of stringKeys) {
    if (key in meta && (typeof meta[key] !== "string" || meta[key] === "")) {
      throw new Error(`${name}: "${key}" must be a non-empty string`);
    }
    if (typeof meta[key] === "string" && meta[key] !== meta[key].trim()) {
      throw new Error(`${name}: "${key}" has surrounding whitespace`);
    }
  }
  if (!/^[a-z]{2,3}$/.test(meta.language)) {
    throw new Error(`${name}: invalid language "${meta.language}"`);
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(meta.id)) {
    throw new Error(`${name}: invalid id "${meta.id}"`);
  }
  if (!meta.id.startsWith(`${meta.language}-`)) {
    throw new Error(`${name}: the id must start with "${meta.language}-"`);
  }
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(meta.collection)) {
    throw new Error(`${name}: invalid collection "${meta.collection}"`);
  }
  if ("work" in meta && !/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(meta.work)) {
    throw new Error(`${name}: invalid work "${meta.work}"`);
  }
  if ("order" in meta && !Number.isInteger(meta.order)) {
    throw new Error(`${name}: "order" must be an integer`);
  }
  if ("hidden" in meta && typeof meta.hidden !== "boolean") {
    throw new Error(`${name}: "hidden" must be true or false`);
  }
  if ("numberedVerses" in meta && typeof meta.numberedVerses !== "boolean") {
    throw new Error(`${name}: "numberedVerses" must be true or false`);
  }
  if ("lineBreaks" in meta && !["preserve", "flow"].includes(meta.lineBreaks)) {
    throw new Error(`${name}: "lineBreaks" must be "preserve" or "flow"`);
  }
  if ("includes" in meta) {
    if (
      !Array.isArray(meta.includes) ||
      meta.includes.length === 0 ||
      meta.includes.some((id) => typeof id !== "string")
    ) {
      throw new Error(`${name}: "includes" must be a list of ids`);
    }
  }
}

const headingPattern = /^#[ \t]+(.*?)[ \t]*$/;
const headingIdPattern = /[ \t]*\{#([a-z0-9]+(?:-[a-z0-9]+)*)\}$/;

/**
 * Parses the body: `# Heading` lines start chapters, blank lines separate
 * paragraphs, the lines of a paragraph are trimmed and joined by spaces. A
 * paragraph that starts with `#` or `\` is written with a leading `\`.
 * A heading may end with `{#chapter-id}` to fix the id of the chapter.
 */
export function parseBody(body, name = "text", separator = " ") {
  const chapters = [];
  let lines = [];
  const flush = () => {
    if (lines.length > 0) {
      if (chapters.length === 0) {
        throw new Error(`${name}: text before the first "# " chapter heading`);
      }
      const paragraph = joinParagraph(lines, separator === "\n");
      chapters.at(-1).paragraphs.push(paragraph.replace(/^\\(?=[#\\])/, ""));
      lines = [];
    }
  };
  for (const [index, raw] of body.split("\n").entries()) {
    const line = raw.trim();
    if (line === "") {
      flush();
    } else if (line.startsWith("#")) {
      const match = headingPattern.exec(line);
      if (match == null || match[1] === "") {
        throw new Error(
          `${name}:${index + 1}: invalid heading "${line}" (only "# Title" ` +
            `is allowed; escape a text starting with # as \\#)`,
        );
      }
      flush();
      let title = match[1];
      let id = null;
      const idMatch = headingIdPattern.exec(title);
      if (idMatch != null) {
        id = idMatch[1];
        title = title.slice(0, idMatch.index);
      }
      if (title === "") {
        throw new Error(`${name}:${index + 1}: empty chapter title`);
      }
      chapters.push({ title, id, paragraphs: [] });
    } else {
      lines.push(raw);
    }
  }
  flush();
  return chapters;
}

/** Parses one source file. */
export function parseText(source, name = "text") {
  const { meta, body } = splitFrontMatter(source, name);
  checkMeta(meta, name);
  const chapters = parseBody(body, name, preserveLines(meta) ? "\n" : " ");
  if (meta.includes != null) {
    if (chapters.length > 0) {
      throw new Error(`${name}: a book with "includes" must have no text`);
    }
  } else {
    if (chapters.length === 0) {
      throw new Error(`${name}: no chapters`);
    }
    for (const { title, paragraphs } of chapters) {
      if (paragraphs.length === 0) {
        throw new Error(`${name}: chapter "${title}" is empty`);
      }
    }
  }
  return { meta, chapters };
}

/**
 * Renders a source file, the inverse of `parseText()`. A paragraph is a string
 * or a list of lines (a stanza of a poem, written one verse line per line).
 */
export function renderText(meta, chapters) {
  const ordered = {};
  for (const key of keys) {
    if (meta[key] != null) {
      ordered[key] = meta[key];
    }
  }
  const front = stringify(ordered, { lineWidth: 0 }).trimEnd();
  const parts = [`---\n${front}\n---\n`];
  for (const { title, id, paragraphs } of chapters) {
    if (title === "" || title !== title.trim() || /\n/.test(title)) {
      throw new Error(`${meta.id}: cannot render chapter title "${title}"`);
    }
    parts.push(`# ${title}${id != null ? ` {#${id}}` : ""}\n`);
    for (const paragraph of paragraphs) {
      const lines = Array.isArray(paragraph)
        ? paragraph
        : paragraph.split("\n");
      if (
        lines.length === 0 ||
        lines.some(
          (line, index) =>
            line === "" ||
            line !== line.trim() ||
            /[\r\n]/.test(line) ||
            (index > 0 && line.startsWith("#")),
        )
      ) {
        throw new Error(`${meta.id}: cannot render paragraph "${paragraph}"`);
      }
      const escape = /^[#\\]/.test(lines[0]) ? "\\" : "";
      parts.push(
        `${escape}${lines.join(preserveLines(meta) ? "\n" : " \n")}\n`,
      );
    }
  }
  return parts.join("\n");
}

const collator = new Intl.Collator("en", { numeric: true });

function preserveLines(meta) {
  return meta.lineBreaks != null
    ? meta.lineBreaks === "preserve"
    : meta.collection.split("/")[0] === "poetry";
}

export function slugify(text) {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ß", "ss")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

/** Assigns the stable chapter ids: explicit ones, or derived from the title. */
export function chapterIds(chapters, name = "text") {
  const used = new Set(chapters.map(({ id }) => id).filter((id) => id != null));
  if (used.size < chapters.filter(({ id }) => id != null).length) {
    throw new Error(`${name}: duplicate explicit chapter id`);
  }
  const taken = new Set();
  return chapters.map(({ title, id }, index) => {
    if (id != null) {
      taken.add(id);
      return id;
    }
    const base = slugify(title) || `chapter-${index + 1}`;
    let candidate = base;
    for (let n = 2; used.has(candidate) || taken.has(candidate); n++) {
      candidate = `${base}-${n}`;
    }
    taken.add(candidate);
    return candidate;
  });
}

/**
 * The layout limits of the lint pass. A text with preserved line breaks (a
 * poem, a song, a gospel passage) should have stanzas of at most `maxLines`
 * lines of at most `maxLineLength` characters. Flowing prose should have
 * paragraphs of at most `maxProseLines` lines of `maxLineLength` characters.
 */
export const lintLimits = {
  maxLines: 10,
  maxLineLength: 80,
  maxProseLines: 10,
};

/**
 * Lints the layout of a parsed text: stanzas or paragraphs that are too long
 * to show well on one page. Returns warnings, one per rule, and never throws;
 * the build reports them but does not fail. A verse reference is not counted.
 */
export function lintText(
  { meta, chapters, name = meta.id },
  limits = lintLimits,
) {
  const { maxLines, maxLineLength, maxProseLines } = limits;
  const maxChars = maxProseLines * maxLineLength;
  const preserve = preserveLines(meta);
  const rules = preserve
    ? [
        [
          "stanza",
          `over ${maxLines} lines`,
          (p) => p.split("\n").length,
          maxLines,
          "lines",
        ],
        [
          "line",
          `over ${maxLineLength} characters`,
          null,
          maxLineLength,
          "characters",
        ],
      ]
    : [
        [
          "paragraph",
          `over ${maxChars} characters (${maxProseLines} lines)`,
          (p) => p.length,
          maxChars,
          "characters",
        ],
      ];
  const found = rules.map(() => ({ count: 0, worst: 0, first: null }));
  const note = (index, size, where) => {
    const f = found[index];
    if (size > rules[index][3]) {
      f.count += 1;
      if (f.first == null) f.first = where;
      f.worst = Math.max(f.worst, size);
    }
  };
  for (const { title, paragraphs } of chapters) {
    paragraphs.forEach((raw, index) => {
      const paragraph = meta.numberedVerses
        ? raw.replace(/^\d+(?:-\d+)?\. /, "")
        : raw;
      const where = `"${title}" paragraph ${index + 1}`;
      if (preserve) {
        note(0, rules[0][2](paragraph), where);
        for (const line of paragraph.split("\n")) note(1, line.length, where);
      } else {
        note(0, rules[0][2](paragraph), where);
      }
    });
  }
  return found.flatMap(({ count, worst, first }, index) => {
    if (count === 0) return [];
    const [what, limit, , , unit] = rules[index];
    const plural = count === 1 ? what : `${what}s`;
    return [
      `${name}: ${count} ${plural} ${limit}, longest ${worst} ${unit}, first in ${first}`,
    ];
  });
}

/** Reads, parses and validates all the text files of a directory. */
export function loadTexts(dir = textsDir) {
  const texts = [];
  for (const name of readdirSync(dir).sort()) {
    if (name === "README.md" || name.startsWith(".")) {
      continue;
    }
    if (statSync(join(dir, name)).isDirectory()) {
      throw new Error(`${name}: the texts directory must be flat`);
    }
    if (!name.endsWith(".md")) {
      throw new Error(`${name}: unexpected file, only .md files are allowed`);
    }
    const text = parseText(readFileSync(join(dir, name), "utf-8"), name);
    if (name !== `${text.meta.id}.md`) {
      throw new Error(`${name}: the file name must be "${text.meta.id}.md"`);
    }
    texts.push({ ...text, name });
  }
  const byId = new Map();
  for (const text of texts) {
    if (byId.has(text.meta.id)) {
      throw new Error(`duplicate id ${text.meta.id}`);
    }
    byId.set(text.meta.id, text);
  }
  for (const text of texts) {
    for (const id of text.meta.includes ?? []) {
      const member = byId.get(id);
      if (member == null || member.meta.includes != null) {
        throw new Error(`${text.name}: "includes" has an invalid id "${id}"`);
      }
      if (member.meta.language !== text.meta.language) {
        throw new Error(`${text.name}: "${id}" has another language`);
      }
    }
  }
  return texts;
}

/**
 * Derives the library from the texts: the metadata entries (the contract of
 * `libraryEntries` in `@keybr/content`), the contents (`[title, paragraphs]`
 * chapters, the data of `loadContent()`) and the cover of every book.
 */
export function buildLibrary(texts, { assets = assetsDir } = {}) {
  const byId = new Map(texts.map((text) => [text.meta.id, text]));
  const contents = new Map();
  const entries = [];
  const covers = new Map();
  const sorted = [...texts].sort(
    (a, b) =>
      collator.compare(a.meta.collection, b.meta.collection) ||
      (a.meta.order ?? 1000) - (b.meta.order ?? 1000) ||
      collator.compare(a.meta.id, b.meta.id),
  );
  for (const { meta, chapters, name } of sorted) {
    const members =
      meta.includes != null
        ? meta.includes.flatMap((id) => byId.get(id).chapters)
        : chapters;
    const ids = chapterIds(members, name);
    const verseRefs = [];
    const content = members.map(({ title, paragraphs }) => [
      title,
      paragraphs.map((text) => {
        if (!meta.numberedVerses) return text;
        const match = /^(\d+(?:-\d+)?)\. (.+)$/su.exec(text);
        if (!match)
          throw new Error(`${name}: missing verse reference in "${text}"`);
        verseRefs.push(match[1]);
        return match[2];
      }),
    ]);
    let paragraphIndex = 0;
    const entry = {
      id: meta.id,
      language: meta.language,
      title: meta.title,
      author: meta.author,
      collection: meta.collection,
      ...(meta.work != null ? { work: meta.work } : {}),
      ...(meta.numberedVerses ? { verseRefs } : {}),
      ...(meta.lineBreaks ? { lineBreaks: meta.lineBreaks } : {}),
      ...(meta.edition != null ? { edition: meta.edition } : {}),
      ...(meta.source != null ? { source: meta.source } : {}),
      chapters: members.map(({ title, paragraphs }, index) => {
        const chapter = { id: ids[index], title, paragraphIndex };
        paragraphIndex += paragraphs.length;
        return chapter;
      }),
      ...(meta.hidden ? { hidden: true } : {}),
    };
    entries.push(entry);
    contents.set(meta.id, content);
    const cover = meta.cover ?? meta.id;
    if (!byId.has(cover)) {
      throw new Error(`${name}: unknown cover book "${cover}"`);
    }
    if (!existsSync(join(assets, `cover-image-${cover}.jpg`))) {
      throw new Error(
        `${name}: missing packages/keybr-content/assets/cover-image-${cover}.jpg ` +
          `(add it, or set "cover:" to the id of a book that has a cover)`,
      );
    }
    covers.set(meta.id, cover);
  }
  return {
    entries,
    covers,
    contents,
    aggregates: new Map(
      texts
        .filter(({ meta }) => meta.includes != null)
        .map(({ meta }) => [meta.id, meta.includes]),
    ),
  };
}

/** The data file of a book, formatted like upstream's data files. */
export function renderJson(content) {
  return JSON.stringify(content, null, 2);
}
