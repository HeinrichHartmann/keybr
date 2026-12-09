import { type BooksLesson } from "@keybr/lesson";

type Position = Pick<
  BooksLesson,
  "book" | "paragraphIndex" | "wordIndex" | "wordList"
>;

const key = ({ book, paragraphIndex }: Position) =>
  `static-site.library.${book.id}.start-${paragraphIndex}.word`;

export const bookmarks = {
  restore(lesson: Position) {
    const index = Number(localStorage.getItem(key(lesson)));
    return Number.isSafeInteger(index) &&
      index >= 0 &&
      index < lesson.wordList.length
      ? index
      : 0;
  },
  save(lesson: Position) {
    localStorage.setItem(key(lesson), String(lesson.wordIndex));
  },
};
