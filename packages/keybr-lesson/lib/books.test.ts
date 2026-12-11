import { test } from "node:test";
import { Book } from "@keybr/content";
import { Layout, loadKeyboard } from "@keybr/keyboard";
import { FakePhoneticModel } from "@keybr/phonetic-model";
import { Settings } from "@keybr/settings";
import { verseBreak } from "@keybr/textinput";
import { deepEqual, equal } from "rich-assert";
import { BooksLesson } from "./books.ts";
import { lessonProps } from "./settings.ts";

test("Psalm references keep the full psalm total after a mid-psalm start", () => {
  const book = Book.ALL.get("de-psalms");
  const start = book.entry.chapters[18].paragraphIndex;
  const lesson = new BooksLesson(
    new Settings().set(lessonProps.books.paragraphIndex, start + 3),
    loadKeyboard(Layout.DE_DE),
    new FakePhoneticModel(),
    { book, content: [["", Array<string>(start + 14).fill("Text")]] },
  );
  lesson.generate();
  deepEqual(lesson.currentPassage?.reference, {
    chapter: "Psalm 19",
    verse: "4",
    total: "14",
  });
});

test("prose keeps short paragraphs separate and resumes inside a paragraph at its start", () => {
  const lesson = new BooksLesson(
    new Settings(),
    loadKeyboard(Layout.EN_US),
    new FakePhoneticModel(),
    {
      book: Book.EN_PETER_PAN,
      content: [["A", ["One.", "Two words\nand more."]]],
    },
  );
  deepEqual(lesson.generate(), ["One."]);
  lesson.wordIndex = 2;
  deepEqual(lesson.generate(), ["Two words", verseBreak, "and more."]);
  equal(lesson.currentPassage?.isLast, true);
  deepEqual(lesson.previousPassage(), ["One."]);
});

test("poetry resumes at a stanza boundary and stops at the last stanza", () => {
  const lesson = new BooksLesson(
    new Settings(),
    loadKeyboard(Layout.EN_US),
    new FakePhoneticModel(),
    {
      book: Book.ALL.get("en-stevenson-the-swing"),
      content: [["Test", ["One two\nThree", "Four\nFive six"]]],
    },
  );
  lesson.wordIndex = 1;
  deepEqual(lesson.generate(), ["One two", verseBreak, "Three"]);
  equal(lesson.currentPassage?.isLast, false);
  deepEqual(lesson.generate(), ["Four", verseBreak, "Five six"]);
  equal(lesson.currentPassage?.isLast, true);
  deepEqual(lesson.generate(), ["Four", verseBreak, "Five six"]);
});
