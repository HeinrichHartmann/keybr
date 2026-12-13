export { libraryEntries } from "./library.generated.ts";

/**
 * A book, song or poem of the library catalog. The entries are generated from
 * the source texts of `library/texts`, see `libraryEntries`.
 */
export type LibraryEntry = {
  /** The id of the `Book`, also the name of the source file. */
  readonly id: string;
  /** The id of the `Language`. */
  readonly language: string;
  readonly title: string;
  readonly author: string;
  /** The logical path of the collection, for example `songs/christmas`. */
  readonly collection: string;
  /**
   * The same work in other languages has the same value, for example
   * `bible/john`. Switching the language opens the translation there.
   */
  readonly work?: string;
  /** Source verse numbers or ranges, one per translated passage. */
  readonly verseRefs?: readonly string[];
  readonly lineBreaks?: "preserve" | "flow";
  readonly edition?: string;
  /** The provenance of the text. */
  readonly source?: string;
  readonly chapters: readonly LibraryChapter[];
  /** The entry is kept for old ids and bookmarks, but not offered. */
  readonly hidden?: boolean;
};

export type LibraryChapter = {
  /** Stable among the chapters of one book. */
  readonly id: string;
  readonly title: string;
  /** The index of the first paragraph of the chapter in `flattenContent()`. */
  readonly paragraphIndex: number;
};
