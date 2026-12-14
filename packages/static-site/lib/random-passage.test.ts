import { test } from "node:test";
import { equal, isTrue } from "rich-assert";
import { randomInText } from "./random-passage.ts";

// Chapters start at 0, 4 and 7 of 10 passages.
const starts = [0, 4, 7];

function seq(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

test("a random passage anywhere avoids the current one", () => {
  equal(randomInText("book", 5, starts, 10, seq(0.5, 0.1)), 1);
});

test("a random passage in the chapter stays in the chapter", () => {
  for (let n = 0; n < 50; n++) {
    const index = randomInText("chapter", 5, starts, 10);
    isTrue(index >= 4 && index < 7 && index !== 5);
  }
});

test("a random chapter starts another chapter at its beginning", () => {
  // 0.5 picks the current chapter (1) first, then 0.9 picks chapter 2.
  equal(randomInText("chapters", 5, starts, 10, seq(0.5, 0.9)), 7);
});

test("a text without chapters is one chapter", () => {
  equal(randomInText("chapters", 3, [], 10), 0);
});
