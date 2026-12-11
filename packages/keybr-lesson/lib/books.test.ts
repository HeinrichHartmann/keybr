import { test } from "node:test";
import { Book } from "@keybr/content";
import { Layout, loadKeyboard } from "@keybr/keyboard";
import { FakePhoneticModel } from "@keybr/phonetic-model";
import { Settings } from "@keybr/settings";
import { verseBreak } from "@keybr/textinput";
import { deepEqual, equal } from "rich-assert";
import { BooksLesson } from "./books.ts";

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
