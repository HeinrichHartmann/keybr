import { rejects } from "node:assert/strict";
import { test } from "node:test";
import { equal } from "rich-assert";
import { resolvePracticeLink } from "./practice-link.ts";

test("source verses are resolved within their chapter", async () => {
  const { book, index } = await resolvePracticeLink(
    "/de",
    "?book=de-psalms&chapter=psalm-23&verse=4",
  );
  equal(book?.entry.verseRefs?.[index], "4");
  equal(
    index,
    book!.entry.chapters.find((c) => c.id === "psalm-23")!.paragraphIndex + 3,
  );
});

test("unnumbered stanzas are one-based, including at the end of a book", async () => {
  const path = "?book=de-song-o-du-froehliche&verse=";
  equal((await resolvePracticeLink("/de", path + "3")).index, 2);
  await rejects(resolvePracticeLink("/de", path + "4"), /Verse not found/);
});

test("invalid destinations are rejected rather than silently opening a default", async () => {
  for (const search of [
    "?book=missing",
    "?theme=missing",
    "?book=en-shakespeare-sonnet-18",
    "?chapter=psalm-23",
    "?book=de-psalms&chapter=missing",
    "?book=de-psalms&verse=0",
  ])
    await rejects(resolvePracticeLink("/de", search));
});
