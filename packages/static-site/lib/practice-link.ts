import { Book } from "@keybr/content";
import { loadContent } from "@keybr/content-books";
import { COLORS } from "@keybr/themes";
import { findSetup } from "./language-setups.ts";

/** Resolve the entire destination before changing any saved preferences. */
export async function resolvePracticeLink(path: string, search: string) {
  const params = new URLSearchParams(search);
  const lang =
    path === "/share" || path === "/books" ? params.get("lang") : path.slice(1);
  const setup = lang == null ? null : findSetup(lang);
  if (lang != null && !setup) throw new Error(`Unknown language: ${lang}`);
  const theme = params.get("theme");
  if (theme != null && (theme === "custom" || COLORS.find(theme).id !== theme))
    throw new Error(`Unknown theme: ${theme}`);
  const id = params.get("book");
  const book = Book.ALL.find((item) => item.id === id);
  if (id != null && !book) throw new Error(`Unknown book: ${id}`);
  if (setup && book && book.language !== setup.language)
    throw new Error(`Language ${lang} does not match ${id}`);
  const chapter = params.get("chapter");
  const verse = params.get("verse");
  let index = 0;
  if (book) {
    const { chapters, verseRefs } = book.entry;
    const n = chapter == null ? 0 : chapters.findIndex((c) => c.id === chapter);
    if (n < 0) throw new Error(`Unknown chapter: ${chapter}`);
    index = chapters[n]?.paragraphIndex ?? 0;
    if (verse != null) {
      if (!/^[1-9]\d*$/.test(verse)) throw new Error(`Invalid verse: ${verse}`);
      const end =
        chapters[n + 1]?.paragraphIndex ??
        verseRefs?.length ??
        (await loadContent(book)).reduce(
          (count, [, paragraphs]) => count + paragraphs.length,
          0,
        );
      if (verseRefs) {
        const start = index;
        index = verseRefs.findIndex((ref, i) => {
          if (i < start || i >= end) return false;
          const [first, last = first] = ref.split("-").map(Number);
          return Number(verse) >= first && Number(verse) <= last;
        });
      } else {
        index += Number(verse) - 1;
      }
      if (index < 0 || index >= end)
        throw new Error(`Verse not found: ${verse}`);
    }
  } else if (chapter != null || verse != null) {
    throw new Error("A passage needs a book.");
  }
  return { setup, theme, book, index };
}
