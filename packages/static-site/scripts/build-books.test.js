import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { books, buildContent, parseSong, render } from "./build-books.js";

const song = `Titel: Ein Lied
Text: Jemand (1800–1850), 1820
Quelle: https://example.com/

Erste Zeile,
zweite Zeile.

Dritte Zeile.
`;

test("a song becomes a chapter, a stanza one paragraph", () => {
  assert.deepEqual(parseSong(song), [
    "Ein Lied",
    ["Erste Zeile, zweite Zeile.", "Dritte Zeile."],
  ]);
});

test("a song needs its header", () => {
  assert.throws(
    () => parseSong("Titel: A\nQuelle: x\n\nZeile"),
    /missing header "Text:"/,
  );
  assert.throws(() => parseSong("Titel: A\nFoo: x\n\nZeile"), /unexpected/);
});

test("a song needs stanzas", () => {
  assert.throws(() => parseSong("Titel: A\nText: B\nQuelle: C"), /no stanzas/);
});

test("the committed data files are up to date with the text files", () => {
  for (const { dir, out } of books) {
    assert.equal(
      readFileSync(out, "utf-8"),
      render(buildContent(dir)),
      `run: node scripts/build-books.js (${out})`,
    );
  }
});

test("the books have their chapters", () => {
  const [songbook, goethe] = books.map(({ dir }) => buildContent(dir));
  assert.equal(songbook.length, 5);
  assert.equal(goethe.length, 8);
});
