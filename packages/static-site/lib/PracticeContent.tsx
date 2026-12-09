import { Book } from "@keybr/content";
import { KeyboardOptions } from "@keybr/keyboard";
import { lessonProps, LessonType } from "@keybr/lesson";
import { SettingsContext, useSettings } from "@keybr/settings";
import { type ReactNode, useMemo } from "react";
import { useIntl } from "react-intl";
import { Link, Navigate, useNavigate } from "react-router";
import { openBook, selectBook, selectedBook } from "./library.ts";
import * as styles from "./PracticeContent.module.less";
import { getShellStrings } from "./strings.ts";

export function BookPicker() {
  const { settings, updateSettings } = useSettings();
  const { language } = KeyboardOptions.from(settings);
  const books = Book.ALL.filter((book) => book.language === language);
  const strings = getShellStrings(useIntl().locale);
  const navigate = useNavigate();
  return (
    <section className={styles.library}>
      <h1>{strings.books}</h1>
      {books.length === 0 && <p>{strings.emptyLibrary}</p>}
      <ul className={styles.list}>
        {books.map((book) => (
          <li key={book.id}>
            <button
              className={styles.book}
              onClick={() => {
                updateSettings(selectBook(settings, book));
                navigate("/books", { replace: true });
              }}
            >
              <img alt="" src={book.coverImage} />
              <span>
                <strong>{book.title}</strong>
                <small>{book.author}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PracticeContent({
  mode,
  children,
}: {
  readonly mode?: LessonType;
  readonly children: ReactNode;
}) {
  const { settings, updateSettings } = useSettings();
  const { language } = KeyboardOptions.from(settings);
  const book = selectedBook(settings, language);
  const navigate = useNavigate();
  const strings = getShellStrings(useIntl().locale);
  const active = mode ?? settings.get(lessonProps.type);
  const scoped = useMemo(() => {
    const next =
      mode === LessonType.BOOKS && book ? openBook(settings, book) : settings;
    return next.get(lessonProps.type) === active
      ? next
      : next.set(lessonProps.type, active);
  }, [settings, mode, book, active]);
  if (!mode) {
    if (active === LessonType.GUIDED)
      return <Navigate to="/guided" replace={true} />;
    if (active === LessonType.WORDLIST)
      return <Navigate to="/words" replace={true} />;
    if (active === LessonType.BOOKS && book)
      return <Navigate to="/books" replace={true} />;
  }
  if (mode === LessonType.BOOKS && !book) {
    return <Navigate to="/books/pick" replace={true} />;
  }
  return (
    <SettingsContext.Provider
      value={{
        settings: scoped,
        updateSettings: (next) => {
          const nextBook = next.get(lessonProps.books.book);
          updateSettings(
            active === LessonType.BOOKS &&
              nextBook !== scoped.get(lessonProps.books.book)
              ? selectBook(next, nextBook)
              : next,
          );
          if (mode && next.get(lessonProps.type) !== mode) navigate("/");
        },
      }}
    >
      <div className={styles.practice}>
        {active === LessonType.BOOKS && (
          <div className={styles.reading}>
            <strong>{scoped.get(lessonProps.books.book).title}</strong>
            <Link to="/books/pick">{strings.changeBook}</Link>
          </div>
        )}
        {children}
      </div>
    </SettingsContext.Provider>
  );
}
