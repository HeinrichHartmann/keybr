import { type Book, type LibraryEntry } from "@keybr/content";
import { loadContent } from "@keybr/content-books";

/** Where a random draw picks from. */
export type RandomScope = "chapter" | "book" | "chapters" | "texts";

/** A text with at most this many passages is opened at its beginning. */
export const shortText = 8;

export type Candidate = {
  readonly book: Book;
  readonly entry: LibraryEntry;
};

export type Target = { readonly book: Book; readonly index: number };

export type Rng = () => number;

const pick = <T>(items: readonly T[], rng: Rng): T =>
  items[Math.floor(rng() * items.length)];

/** The number of passages of a text. */
export async function passageCount(
  book: Book,
  entry: LibraryEntry | undefined,
): Promise<number> {
  if (entry?.verseRefs) return entry.verseRefs.length;
  const content = await loadContent(book);
  return content.reduce(
    (count, [, paragraphs]) => count + paragraphs.length,
    0,
  );
}

/** The chapters as half-open passage ranges; one range without chapters. */
export function chapterRanges(
  entry: LibraryEntry | undefined,
  total: number,
): [number, number][] {
  const chapters = entry?.chapters ?? [];
  if (chapters.length === 0) return [[0, total]];
  return chapters.map(({ paragraphIndex }, i) => [
    paragraphIndex,
    chapters[i + 1]?.paragraphIndex ?? total,
  ]);
}

export function randomIn(
  [start, end]: [number, number],
  rng: Rng,
  avoid: number,
) {
  if (end - start <= 1) return start;
  let index = avoid;
  while (index === avoid) index = start + Math.floor(rng() * (end - start));
  return index;
}

/**
 * Draws a random passage. Within the current text: a passage of the chapter
 * (`chapter`), of the whole text (`book`), or the start of another chapter
 * (`chapters`). Across `texts`: a text first, every text equally likely, then
 * its beginning if it is short (a poem) or a random passage if it is long.
 */
export async function randomPassage(
  scope: RandomScope,
  current: {
    readonly book: Book;
    readonly entry?: LibraryEntry;
    readonly index: number;
  },
  texts: readonly Candidate[],
  rng: Rng = Math.random,
): Promise<Target | null> {
  if (scope === "texts") {
    const others = texts.filter(({ book }) => book !== current.book);
    if (others.length === 0) return null;
    const { book, entry } = pick(others, rng);
    const total = await passageCount(book, entry);
    const short = entry.chapters.length <= 1 && total <= shortText;
    return { book, index: short ? 0 : randomIn([0, total], rng, -1) };
  }
  const { book, entry, index } = current;
  const total = await passageCount(book, entry);
  const ranges = chapterRanges(entry, total);
  const chapter = Math.max(
    0,
    ranges.findIndex(([start, end]) => index >= start && index < end),
  );
  switch (scope) {
    case "chapter":
      return { book, index: randomIn(ranges[chapter], rng, index) };
    case "book":
      return { book, index: randomIn([0, total], rng, index) };
    case "chapters": {
      if (ranges.length <= 1) return { book, index: 0 };
      const others = ranges.filter((_, i) => i !== chapter);
      return { book, index: pick(others, rng)[0] };
    }
  }
}

/**
 * A random passage within one text whose chapters start at `starts`:
 * anywhere (`book`), in the current chapter (`chapter`), or the start of
 * another chapter (`chapters`).
 */
export function randomInText(
  scope: "book" | "chapter" | "chapters",
  index: number,
  starts: readonly number[],
  total: number,
  rng: Rng = Math.random,
): number {
  if (total <= 0) return 0;
  const ranges: [number, number][] = (starts.length > 0 ? starts : [0]).map(
    (start, i, all) => [start, all[i + 1] ?? total],
  );
  const current = Math.max(
    0,
    ranges.findIndex(([start, end]) => index >= start && index < end),
  );
  if (scope === "book") return randomIn([0, total], rng, index);
  if (scope === "chapter") return randomIn(ranges[current], rng, index);
  if (ranges.length <= 1) return ranges[0][0];
  let next = current;
  while (next === current) next = Math.floor(rng() * ranges.length);
  return ranges[next][0];
}
