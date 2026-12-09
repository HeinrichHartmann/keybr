import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildContent, outFile, parseSong, render } from "./build-songbook.js";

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

test("the committed data file is up to date with the song files", () => {
  assert.equal(
    readFileSync(outFile, "utf-8"),
    render(buildContent()),
    "run: node scripts/build-songbook.js",
  );
});

test("every song file records its source", () => {
  const content = buildContent();
  assert.ok(content.length >= 5);
});
