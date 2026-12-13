// Fork addition (not in upstream): switching the language while reading a
// text that exists in several languages (the same `work`, for example
// `bible/john`) opens the translation at the same place. See docs/fork.md.

import { Book, type LibraryEntry } from "@keybr/content";
import { type Language } from "@keybr/keyboard";

/** The same work in the given language, if there is one. */
export function translationOf(book: Book, language: Language): Book | null {
  const { work } = book.entry;
  if (work == null || book.language === language) return null;
  return (
    Book.ALL.find(
      (other) =>
        other.language === language &&
        other.entry.work === work &&
        !other.entry.hidden,
    ) ?? null
  );
}

const range = (ref: string) => {
  const [first, last = first] = ref.split("-").map(Number);
  return [first, last] as const;
};

/**
 * The passage of `to` that corresponds to passage `index` of `from`: the same
 * chapter and, with verse numbers on both sides, the passage that contains
 * the first verse. Otherwise the same relative position in the chapter.
 */
export function translatedIndex(
  from: LibraryEntry,
  to: LibraryEntry,
  index: number,
): number {
  const chapter = Math.max(
    0,
    from.chapters.findLastIndex(
      ({ paragraphIndex }) => paragraphIndex <= index,
    ),
  );
  const target = to.chapters[Math.min(chapter, to.chapters.length - 1)];
  if (target == null) return 0;
  const start = target.paragraphIndex;
  const end =
    to.chapters[to.chapters.indexOf(target) + 1]?.paragraphIndex ??
    to.verseRefs?.length;
  const ref = from.verseRefs?.[index];
  if (ref != null && to.verseRefs != null) {
    const [verse] = range(ref);
    let best = start;
    for (let i = start; i < (end ?? to.verseRefs.length); i++) {
      const [first, last] = range(to.verseRefs[i]);
      if (first > verse) break;
      best = i;
      if (verse <= last) return i;
    }
    return best;
  }
  const fromStart = from.chapters[chapter]?.paragraphIndex ?? 0;
  const fromEnd =
    from.chapters[chapter + 1]?.paragraphIndex ?? from.verseRefs?.length;
  const offset = index - fromStart;
  if (end == null || fromEnd == null || fromEnd <= fromStart) {
    return start + offset;
  }
  const scaled = Math.round((offset * (end - start)) / (fromEnd - fromStart));
  return start + Math.min(Math.max(0, end - start - 1), scaled);
}
