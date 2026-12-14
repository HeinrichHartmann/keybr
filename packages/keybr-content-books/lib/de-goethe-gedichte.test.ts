import { test } from "node:test";
import { Book } from "@keybr/content";
import { deepEqual, equal, isTrue } from "rich-assert";
import { loadContent } from "./load.ts";

// Fork: the book of Goethe poems, see packages/static-site/goethe.

test("the book is registered", () => {
  isTrue(Book.ALL.has(Book.DE_GOETHE_GEDICHTE));
  equal(Book.ALL.get("de-goethe-gedichte"), Book.DE_GOETHE_GEDICHTE);
  equal(Book.DE_GOETHE_GEDICHTE.language.id, "de");
  equal(Book.DE_GOETHE_GEDICHTE.author, "Johann Wolfgang von Goethe");
  isTrue(Book.DE_GOETHE_GEDICHTE.coverImage.length > 0);
});

test("one chapter per poem", async () => {
  const content = await loadContent(Book.DE_GOETHE_GEDICHTE);
  deepEqual(
    content.map(([title]) => title),
    [
      "Heidenröslein",
      "Gefunden",
      "Mailied (Erstdruck 1775 als Mayfest)",
      "Der Fischer",
      "Wandrers Nachtlied (Der du von dem Himmel bist)",
      "Ein Gleiches (Über allen Gipfeln)",
      "Erlkönig",
      "Der Zauberlehrling",
      "Meeresstille",
      "Glückliche Fahrt",
      "Der König in Thule",
    ],
  );
});

test("the poems are typeable text", async () => {
  const content = await loadContent(Book.DE_GOETHE_GEDICHTE);
  for (const [title, paragraphs] of content) {
    isTrue(paragraphs.length > 0, title);
    for (const paragraph of paragraphs) {
      // A stanza keeps the lines of the poem, one per line break.
      for (const line of paragraph.split("\n")) {
        // Letters (with umlauts and ß), spaces and plain punctuation only,
        // none of the typographic quotes and dashes that no key produces.
        isTrue(/^[A-Za-zÄÖÜäöüß'" ,.:;!?-]+$/.test(line), line);
        isTrue(!/\s{2,}/.test(line) && line === line.trim(), line);
      }
    }
  }
});
