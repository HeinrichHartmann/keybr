import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Book } from "@keybr/content";
import { allLocales } from "@keybr/intl";
import { keyboardProps, Language, Layout } from "@keybr/keyboard";
import { lessonProps, LessonType } from "@keybr/lesson";
import { Settings } from "@keybr/settings";
import { equal, isTrue } from "rich-assert";
import {
  applySetup,
  findSetup,
  languageSetups,
  typingTestKeys,
  typingTestProps,
} from "./language-setups.ts";

const de = findSetup("de")!;
const en = findSetup("en")!;

test("setups are complete and consistent", () => {
  equal(languageSetups.length, 3);
  for (const setup of languageSetups) {
    isTrue(allLocales.includes(setup.locale ?? setup.id));
    isTrue(Layout.selectableLayouts(setup.language).includes(setup.layout));
    if (setup.book != null) {
      equal(setup.book.language, setup.language);
    }
  }
});

test("typing test keys exist upstream", () => {
  const source = readFileSync(
    new URL("../../page-typing-test/lib/settings.ts", import.meta.url),
    "utf-8",
  );
  for (const key of Object.values(typingTestKeys)) {
    isTrue(source.includes(`"${key}"`), key);
  }
});

test("apply german setup", () => {
  const settings = applySetup(new Settings(), de);
  equal(settings.get(keyboardProps.language), Language.DE);
  equal(settings.get(keyboardProps.layout), Layout.DE_DE);
  equal(settings.get(typingTestProps.language), Language.DE);
  equal(settings.get(lessonProps.books.book), Book.DE_ALICE_WONDERLAND);
  equal(settings.get(lessonProps.books.paragraphIndex), 0);
  equal(settings.get(typingTestProps.book), Book.DE_ALICE_WONDERLAND);
  equal(settings.get(typingTestProps.bookParagraphIndex), 0);
});

test("apply english setup after german", () => {
  const settings = applySetup(applySetup(new Settings(), de), en);
  equal(settings.get(keyboardProps.language), Language.EN);
  equal(settings.get(keyboardProps.layout), Layout.EN_US);
  equal(settings.get(typingTestProps.language), Language.EN);
  equal(settings.get(lessonProps.books.book), Book.EN_ALICE_WONDERLAND);
});

test("reapplying keeps paragraph indexes", () => {
  let settings = applySetup(new Settings(), de)
    .set(lessonProps.books.paragraphIndex, 7)
    .set(typingTestProps.bookParagraphIndex, 9);
  settings = applySetup(settings, de);
  equal(settings.get(lessonProps.books.paragraphIndex), 7);
  equal(settings.get(typingTestProps.bookParagraphIndex), 9);
});

test("lesson type is unchanged", () => {
  const before = new Settings().set(lessonProps.type, LessonType.BOOKS);
  equal(applySetup(before, de).get(lessonProps.type), LessonType.BOOKS);
});
