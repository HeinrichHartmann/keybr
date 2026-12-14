import { joinParagraph } from "@keybr/content";
import { filterText } from "@keybr/keyboard";

type CodePointSet = { readonly has: (codePoint: number) => boolean };

export type CleanupOptions = {
  readonly codePoints: CodePointSet;
};

export type Passage = {
  readonly chapter: number;
  readonly text: string;
};

const heading = /^\s{0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/;

/**
 * Splits a pasted text into chapters. A Markdown heading starts a chapter and
 * contributes its wording, but not its markup. Two or more blank lines (three
 * line breaks) also start a chapter. Single blank lines do not.
 */
export function splitChapters(source: string): string[] {
  const lines = source.replace(/\r\n?|\u2028|\u2029/g, "\n").split("\n");
  const chapters: string[][] = [[]];
  let blanks = 0;
  for (const line of lines) {
    if (line.trim() === "") {
      blanks += 1;
      continue;
    }
    const match = heading.exec(line);
    let current = chapters[chapters.length - 1];
    if (current.length > 0 && (match != null || blanks >= 2)) {
      current = [];
      chapters.push(current);
    } else if (blanks === 1 && current.length > 0) {
      current.push("");
    }
    blanks = 0;
    if (match) current.push(match[1], "");
    else current.push(line);
  }
  return chapters.map((chapter) => chapter.join("\n").trimEnd());
}

/** Cleans a chapter and returns its words. Empty when nothing is typeable. */
export function cleanWords(
  text: string,
  { codePoints }: CleanupOptions,
): string[] {
  return filterText(text, codePoints)
    .split(/\s+/)
    .filter((word) => word !== "");
}

/**
 * Blank lines separate passages; only marked line breaks survive reflow.
 */
export function buildPassages(
  source: string,
  options: CleanupOptions,
): Passage[] {
  const passages: Passage[] = [];
  let chapter = 0;
  for (const text of splitChapters(source)) {
    const start = passages.length;
    for (const paragraph of text.split(/\n{2,}/)) {
      const cleaned = filterText(
        joinParagraph(paragraph.split("\n")),
        options.codePoints,
      );
      for (const text of splitLongParagraph(cleaned)) {
        passages.push({ chapter, text });
      }
    }
    if (passages.length > start) chapter++;
  }
  return passages;
}

/** About ten lines of 80 characters, the box of the library lint. */
export const maxPassageLength = 720;

/**
 * Splits a paragraph that does not fit the box at sentence ends into parts
 * of similar size. A paragraph without a sentence end stays whole.
 */
export function splitLongParagraph(
  text: string,
  max = maxPassageLength,
): string[] {
  if (text.length <= max) {
    return text ? [text] : [];
  }
  // Possible cuts: after sentence ends only, so the parts join to the text.
  const cuts = [...text.matchAll(/[.!?]+["'”’»)\]]*\s+/g)].map(
    (end) => end.index + end[0].length,
  );
  const parts = Math.ceil(text.length / max);
  const chosen: number[] = [];
  for (let k = 1; k < parts; k++) {
    const target = (text.length * k) / parts;
    let best = -1;
    for (const cut of cuts) {
      if (
        cut > (chosen.at(-1) ?? 0) &&
        (best < 0 || Math.abs(cut - target) < Math.abs(best - target))
      ) {
        best = cut;
      }
    }
    if (best > 0 && best < text.length) chosen.push(best);
  }
  const result: string[] = [];
  let start = 0;
  for (const cut of [...chosen, text.length]) {
    const part = text.slice(start, cut).trim();
    if (part !== "") result.push(part);
    start = cut;
  }
  return result;
}

/** A short title from the first heading or nonempty line. */
export function titleOf(source: string): string {
  for (const line of source.split(/\r\n?|\n|\u2028|\u2029/)) {
    const match = heading.exec(line);
    const title = (match != null ? match[1] : line).trim().replace(/\s+/g, " ");
    if (title !== "") {
      return title.length > 60 ? `${title.substring(0, 59)}…` : title;
    }
  }
  return "";
}

/**
 * Clean the editor contents without discarding paragraph or hard-break markers.
 */
export function cleanText(text: string, options: CleanupOptions): string {
  return text
    .split(/\r\n?|\n|\u2028|\u2029/)
    .map((line) => {
      const text = cleanWords(line, options).join(" ");
      return text && line.endsWith(" ") ? text + " " : text;
    })
    .join("\n");
}
