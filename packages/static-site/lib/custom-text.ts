import { filterText } from "@keybr/keyboard";

type CodePointSet = { readonly has: (codePoint: number) => boolean };

export type CleanupOptions = {
  readonly codePoints: CodePointSet;
  readonly language: {
    readonly includes: (codePoint: number) => boolean;
    readonly lowerCase: (text: string) => string;
  };
  /** The existing "remove punctuation" behavior. */
  readonly lettersOnly: boolean;
  readonly lowercase: boolean;
};

export type Passage = {
  readonly chapter: number;
  readonly words: readonly string[];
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
    current.push(match != null ? match[1] : line);
  }
  return chapters.map((chapter) => chapter.join("\n"));
}

/** Cleans a chapter and returns its words. Empty when nothing is typeable. */
export function cleanWords(
  text: string,
  { codePoints, language, lettersOnly, lowercase }: CleanupOptions,
): string[] {
  let allowed = codePoints;
  if (lettersOnly) {
    allowed = {
      has: (codePoint) =>
        codePoints.has(codePoint) && language.includes(codePoint),
    };
  }
  // Typographic punctuation becomes its typeable equivalent, unless the
  // keyboard can type the character itself.
  const normalized = Array.from(text, (char) => {
    const codePoint = char.codePointAt(0)!;
    return codePoints.has(codePoint)
      ? char
      : String.fromCodePoint(filterText.normalize(codePoint));
  }).join("");
  let result = filterText(normalized, allowed);
  if (lowercase) {
    result = language.lowerCase(result);
  }
  return result.split(/\s+/).filter((word) => word !== "");
}

/**
 * Turns a source text into ordered passages of at most `size` words. A
 * passage never crosses a chapter, and short passages are not padded.
 */
export function buildPassages(
  source: string,
  options: CleanupOptions,
  size: number,
): Passage[] {
  const passages: Passage[] = [];
  let chapter = 0;
  for (const text of splitChapters(source)) {
    const words = cleanWords(text, options);
    if (words.length === 0) {
      continue;
    }
    for (let i = 0; i < words.length; i += size) {
      passages.push({ chapter, words: words.slice(i, i + size) });
    }
    chapter += 1;
  }
  return passages;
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
 * Cleans a text for display, keeping its lines. Lines without anything
 * typeable are dropped.
 */
export function cleanText(text: string, options: CleanupOptions): string {
  return text
    .split(/\r\n?|\n|\u2028|\u2029/)
    .map((line) => cleanWords(line, options).join(" "))
    .filter((line) => line !== "")
    .join("\n");
}

/** Cuts the whole text into passages of at most `size` words. */
export function passagesOf(
  text: string,
  options: CleanupOptions,
  size: number,
): Passage[] {
  const words = cleanWords(text, options);
  const passages: Passage[] = [];
  for (let i = 0; i < words.length; i += size) {
    passages.push({ chapter: 0, words: words.slice(i, i + size) });
  }
  return passages;
}
