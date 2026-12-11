import { test } from "node:test";
import { Book } from "@keybr/content";
import { deepEqual, equal, isTrue } from "rich-assert";
import { loadContent } from "./load.ts";

// Fork: the book of German Christmas songs, see packages/static-site/songbook.

test("the book is registered", () => {
  isTrue(Book.ALL.has(Book.DE_WEIHNACHTSLIEDER));
  equal(Book.ALL.get("de-weihnachtslieder"), Book.DE_WEIHNACHTSLIEDER);
  equal(Book.DE_WEIHNACHTSLIEDER.language.id, "de");
  equal(Book.DE_WEIHNACHTSLIEDER.title, "Weihnachtslieder");
  isTrue(Book.DE_WEIHNACHTSLIEDER.coverImage.length > 0);
});

test("one chapter per song", async () => {
  const content = await loadContent(Book.DE_WEIHNACHTSLIEDER);
  deepEqual(
    content.map(([title]) => title),
    [
      "O du fröhliche",
      "Stille Nacht, heilige Nacht",
      "Morgen, Kinder, wird's was geben",
      "Leise rieselt der Schnee",
      "Es ist ein Ros entsprungen",
    ],
  );
});

test("the songs are typeable text", async () => {
  const content = await loadContent(Book.DE_WEIHNACHTSLIEDER);
  for (const [title, paragraphs] of content) {
    isTrue(paragraphs.length > 0, title);
    for (const paragraph of paragraphs) {
      // Letters (with umlauts and ß), spaces, newlines and plain punctuation only.
      isTrue(/^[A-Za-zÄÖÜäöüß' ,.:;!?\n-]+$/.test(paragraph), paragraph);
      isTrue(
        !/\s{2,}/.test(paragraph.replaceAll("\n", " ")) &&
          paragraph === paragraph.trim(),
      );
    }
  }
});
