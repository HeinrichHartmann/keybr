import { Book, libraryEntries, type LibraryEntry } from "@keybr/content";
import { type Language } from "@keybr/keyboard";

const collections = [
  ["fiction", "Stories & novels", "Geschichten & Romane"],
  ["poetry", "Poetry", "Gedichte"],
  ["poetry/goethe", "Goethe", "Goethe"],
  ["songs", "Songs", "Lieder"],
  ["songs/christmas", "Christmas songs", "Weihnachtslieder"],
  ["bible", "Bible", "Bibel"],
  ["bible/old-testament", "Old Testament", "Altes Testament"],
  ["bible/new-testament", "New Testament", "Neues Testament"],
  ["wisdom", "Philosophy & wisdom", "Philosophie & Weisheit"],
  ["other", "More texts", "Weitere Texte"],
] as const;

export type LibraryText = {
  readonly book: Book;
  readonly entry: LibraryEntry;
};

export function libraryTexts(language: Language): LibraryText[] {
  return [...Book.ALL]
    .filter((book) => book.language === language)
    .map((book) => ({
      book,
      entry: libraryEntries.find(({ id }) => id === book.id) ?? {
        id: book.id,
        language: language.id,
        title: book.title,
        author: book.author,
        collection: "other",
        chapters: [],
      },
    }))
    .filter(({ entry }) => !entry.hidden);
}

/** The catalog entry of a book, or undefined for books outside the catalog. */
export function findEntry(id: string): LibraryEntry | undefined {
  return libraryEntries.find((entry) => entry.id === id);
}

export function collectionTitle(id: string, locale: string): string {
  const definition = collections.find(([key]) => key === id);
  return (
    definition?.[locale.startsWith("de") ? 2 : 1] ?? id.split("/").at(-1) ?? id
  );
}

export function collectionPath(id: string, locale: string) {
  return id
    .split("/")
    .filter(Boolean)
    .map((_, index, parts) => {
      const path = parts.slice(0, index + 1).join("/");
      return { id: path, title: collectionTitle(path, locale) };
    });
}

export function collectionHref(id = "") {
  return `/books/pick${id ? `/${id}` : ""}`;
}

export function inCollection(text: LibraryText, id: string) {
  return (
    text.entry.collection === id || text.entry.collection.startsWith(`${id}/`)
  );
}

export function childCollections(texts: readonly LibraryText[], parent = "") {
  const ids = new Set<string>();
  const prefix = parent ? `${parent}/` : "";
  for (const { entry } of texts) {
    if (entry.collection.startsWith(prefix)) {
      const child = entry.collection.slice(prefix.length).split("/")[0];
      if (child) ids.add(`${prefix}${child}`);
    }
  }
  const order = (id: string) => {
    const index = collections.findIndex(([key]) => key === id);
    return index < 0 ? collections.length : index;
  };
  return [...ids].sort((a, b) => order(a) - order(b) || a.localeCompare(b));
}

export function searchLibrary(
  texts: readonly LibraryText[],
  query: string,
  locale: string,
) {
  const normalize = (value: string) =>
    value.normalize("NFKD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale);
  const words = normalize(query).trim().split(/\s+/);
  return texts.filter(({ entry }) => {
    const value = normalize(
      [
        entry.title,
        entry.author,
        entry.edition ?? "",
        ...collectionPath(entry.collection, locale).map(({ title }) => title),
      ].join(" "),
    );
    return words.every((word) => value.includes(word));
  });
}
