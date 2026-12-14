import { test } from "node:test";
import { deepEqual, equal } from "rich-assert";
import {
  buildPassages,
  cleanText,
  type CleanupOptions,
  cleanWords,
  splitChapters,
  splitLongParagraph,
  titleOf,
} from "./custom-text.ts";

const typeable = new Set(
  [
    ..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 !\".,?-'",
  ].map((c) => c.codePointAt(0)!),
);

const options: CleanupOptions = { codePoints: typeable };

test("normalization keeps punctuation and capitalization", () => {
  const source = "“Hello!” \u{1F33B} World";
  deepEqual(cleanWords(source, options), ["“Hello!”", "World"]);
});

test("emoji and invisible formatting do not join words", () => {
  deepEqual(cleanWords("one\u{1F33B}two​three", options), [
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
    "Next\n\nThird.",
  ]);
});

test("line endings and heading markup", () => {
  deepEqual(splitChapters("# A #\r\nx\r\n\r\n\r\n\r\ny"), ["A\n\nx", "y"]);
  deepEqual(splitChapters("#nospace\n####### seven"), [
    "#nospace\n####### seven",
  ]);
});

test("empty chapters are dropped, passages stay in order within chapters", () => {
  const passages = buildPassages(
    "\u{1F33B}\n\n\n\n# One\na b c d e\n\n\n\nf g",
    options,
  );
  deepEqual(
    passages.map(({ chapter, text }) => [chapter, text]),
    [
      [0, "One"],
      [0, "a b c d e"],
      [1, "f g"],
    ],
  );
});

test("pasting preserves paragraphs and only marked line breaks", () => {
  const draft = cleanText("first\r\nline  \r\nsecond\r\n\r\nlast", options);
  deepEqual(buildPassages(draft, options), [
    { chapter: 0, text: "first line\nsecond" },
    { chapter: 0, text: "last" },
  ]);
});

test("nothing typeable", () => {
  equal(buildPassages("\u{1F33B}\u{1F33B}\n\n", options).length, 0);
  equal(buildPassages("", options).length, 0);
});

test("title", () => {
  equal(titleOf("\n\n## The  Title\nbody"), "The Title");
  equal(titleOf("x".repeat(100)).length, 60);
  equal(titleOf("  \n "), "");
});

test("a long paragraph is split at sentence ends, losing nothing", () => {
  const sentence = (n: number) => `Sentence ${n} has some words in it here.`;
  const text = Array.from({ length: 40 }, (_, i) => sentence(i)).join(" ");
  const parts = splitLongParagraph(text, 720);
  equal(parts.length, Math.ceil(text.length / 720));
  equal(parts.join(" "), text);
  for (const part of parts) {
    equal(part.length <= 900, true);
    equal(part.endsWith("."), true);
  }
  // Short paragraphs and paragraphs without a sentence end stay whole.
  deepEqual(splitLongParagraph("Short."), ["Short."]);
  const run = "word ".repeat(300).trim();
  deepEqual(splitLongParagraph(run), [run]);
  deepEqual(splitLongParagraph(""), []);
});
