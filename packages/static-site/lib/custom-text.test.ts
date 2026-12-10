import { test } from "node:test";
import { deepEqual, equal } from "rich-assert";
import {
  buildPassages,
  type CleanupOptions,
  cleanWords,
  splitChapters,
  titleOf,
} from "./custom-text.ts";

const letters = /[\p{L}]/u;
const typeable = new Set(
  [
    ..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 !\".,?-'",
  ].map((c) => c.codePointAt(0)!),
);

function options(lettersOnly: boolean, lowercase: boolean): CleanupOptions {
  return {
    codePoints: typeable,
    language: {
      includes: (codePoint) => letters.test(String.fromCodePoint(codePoint)),
      lowerCase: (text) => text.toLowerCase(),
    },
    lettersOnly,
    lowercase,
  };
}

test("normalization with and without the cleanup settings", () => {
  const source = "“Hello!” \u{1F33B} World";
  deepEqual(cleanWords(source, options(false, false)), ['"Hello!"', "World"]);
  deepEqual(cleanWords(source, options(true, true)), ["hello", "world"]);
});

test("emoji and invisible formatting do not join words", () => {
  deepEqual(cleanWords("one\u{1F33B}two​three", options(false, false)), [
    "one",
    "two",
    "three",
  ]);
});

test("chapters: paragraph break, large gap and heading", () => {
  const source = "First one.\n\nSame chapter.\n   \n\nSecond.\n## Next\nThird.";
  deepEqual(splitChapters(source), [
    "First one.\n\nSame chapter.",
    "Second.",
    "Next\nThird.",
  ]);
});

test("line endings and heading markup", () => {
  deepEqual(splitChapters("# A #\r\nx\r\n\r\n\r\n\r\ny"), ["A\nx", "y"]);
  deepEqual(splitChapters("#nospace\n####### seven"), [
    "#nospace\n####### seven",
  ]);
});

test("empty chapters are dropped, passages stay in order within chapters", () => {
  const passages = buildPassages(
    "\u{1F33B}\n\n\n\n# One\na b c d e\n\n\n\nf g",
    options(false, false),
    2,
  );
  deepEqual(
    passages.map(({ chapter, words }) => [chapter, words.join(" ")]),
    [
      [0, "One a"],
      [0, "b c"],
      [0, "d e"],
      [1, "f g"],
    ],
  );
});

test("a short final passage is not padded", () => {
  const passages = buildPassages("a b c", options(false, false), 2);
  deepEqual(
    passages.map(({ words }) => words.length),
    [2, 1],
  );
});

test("nothing typeable", () => {
  equal(
    buildPassages("\u{1F33B}\u{1F33B}\n\n", options(false, false), 5).length,
    0,
  );
  equal(buildPassages("", options(false, false), 5).length, 0);
});

test("title", () => {
  equal(titleOf("\n\n## The  Title\nbody"), "The Title");
  equal(titleOf("x".repeat(100)).length, 60);
  equal(titleOf("  \n "), "");
});
