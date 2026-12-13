import { Book } from "@keybr/content";
import { type LocaleId } from "@keybr/intl";
import { KeyboardOptions, Language, Layout } from "@keybr/keyboard";
import { lessonProps } from "@keybr/lesson";
import { itemProp, numberProp, type Settings } from "@keybr/settings";
import { openBook, selectBook, selectedBook } from "./library.ts";
import { translatedIndex, translationOf } from "./translation.ts";

/**
 * A complete language setup: what a language means for practice.
 * See openspec change `unify-language-selector`.
 */
export type LanguageSetup = {
  /** The id of the choice in the language dropdown. */
  readonly id: string;
  /** The UI locale to switch to, when it differs from the id (Latin has no UI translation). */
  readonly locale?: LocaleId;
  /** The typing language. */
  readonly language: Language;
  /** The keyboard layout. */
  readonly layout: Layout;
  /** The book for book lessons and the typing test, if any. */
  readonly book: Book | null;
};

export const languageSetups: readonly LanguageSetup[] = [
  {
    id: "en",
    language: Language.EN,
    layout: Layout.EN_US,
    book: Book.EN_ALICE_WONDERLAND,
  },
  {
    id: "de",
    language: Language.DE,
    layout: Layout.DE_DE,
    book: Book.DE_ALICE_WONDERLAND,
  },
  {
    id: "la",
    locale: "en",
    language: Language.LA,
    layout: Layout.EN_US,
    book:
      Book.ALL.find((book) => book.id === "la-caesar-de-bello-gallico") ?? null,
  },
];

export function findSetup(id: string): LanguageSetup | null {
  return languageSetups.find((setup) => setup.id === id) ?? null;
}

/**
 * Typing test settings. `typingTestProps` is not exported by
 * `@keybr/page-typing-test`, so these are fork-local definitions with the
 * same keys. A test checks that the keys still exist upstream.
 */
export const typingTestKeys = {
  language: "typingTest.textSource.language",
  book: "typingTest.book",
  bookParagraphIndex: "typingTest.book.paragraphIndex",
} as const;

export const typingTestProps = {
  language: itemProp(typingTestKeys.language, Language.ALL, Language.EN),
  book: itemProp(typingTestKeys.book, Book.ALL, Book.EN_ALICE_WONDERLAND),
  bookParagraphIndex: numberProp(typingTestKeys.bookParagraphIndex, 0, {
    min: 0,
    max: 1000,
  }),
} as const;

/**
 * Applies a language setup to the settings. The lesson type and all other
 * settings are left untouched.
 */
export function applySetup(settings: Settings, setup: LanguageSetup): Settings {
  let result = KeyboardOptions.from(settings)
    .withLanguage(setup.language)
    .withLayout(setup.layout)
    .save(settings);
  result = result.set(typingTestProps.language, setup.language);
  const { book } = setup;
  // Reading a text that exists in the new language: continue there, at the
  // same chapter and verse.
  const current = settings.get(lessonProps.books.book);
  const translation = translationOf(current, setup.language);
  if (translation != null) {
    result = selectBook(result, translation).set(
      lessonProps.books.paragraphIndex,
      translatedIndex(
        current.entry,
        translation.entry,
        settings.get(lessonProps.books.paragraphIndex),
      ),
    );
  }
  if (book != null) {
    if (translation == null) {
      result = openBook(result, selectedBook(result, setup.language) ?? book);
    }
    if (result.get(typingTestProps.book) !== book) {
      result = result
        .set(typingTestProps.book, book)
        .set(typingTestProps.bookParagraphIndex, 0);
    }
  }
  return result;
}
