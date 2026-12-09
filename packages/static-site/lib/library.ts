import { Book } from "@keybr/content";
import { type Language } from "@keybr/keyboard";
import { lessonProps } from "@keybr/lesson";
import { numberProp, type Settings, stringProp } from "@keybr/settings";

const selection = (language: Language) =>
  stringProp(`static-site.library.${language.id}.selected`, "");
const paragraph = (book: Book) =>
  numberProp(`static-site.library.${book.id}.paragraph`, 0, { min: 0 });

export function selectedBook(settings: Settings, language: Language) {
  const id = settings.get(selection(language));
  return Book.ALL.find((book) => book.language === language && book.id === id);
}

export function openBook(settings: Settings, book: Book) {
  const previous = settings.get(lessonProps.books.book);
  if (book === previous) return settings;
  return settings
    .set(paragraph(previous), settings.get(lessonProps.books.paragraphIndex))
    .set(lessonProps.books.book, book)
    .set(lessonProps.books.paragraphIndex, settings.get(paragraph(book)));
}

export function selectBook(settings: Settings, book: Book) {
  return openBook(settings, book).set(selection(book.language), book.id);
}
