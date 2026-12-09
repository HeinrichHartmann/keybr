import { KeyboardOptions } from "@keybr/keyboard";
import { lessonProps, LessonType } from "@keybr/lesson";
import { SettingsContext, useSettings } from "@keybr/settings";
import { type ReactNode, useMemo } from "react";
import { useIntl } from "react-intl";
import { Link, Navigate, useNavigate } from "react-router";
import { bookmarks } from "./bookmarks.ts";
import { collectionPath, findEntry } from "./collections.ts";
import { openBook, selectBook, selectedBook } from "./library.ts";
import * as styles from "./PracticeContent.module.less";
import { getShellStrings } from "./strings.ts";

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
        {active === LessonType.BOOKS && book && (
          <ReadingHeader
            book={book}
            onChapter={(paragraphIndex) => {
              bookmarks.reset(book, paragraphIndex);
              updateSettings(
                scoped.set(lessonProps.books.paragraphIndex, paragraphIndex),
              );
            }}
          />
        )}
        {children}
      </div>
    </SettingsContext.Provider>
  );
}

function ReadingHeader({
  book,
  onChapter,
}: {
  readonly book: { readonly id: string; readonly title: string };
  readonly onChapter: (paragraphIndex: number) => void;
}) {
  const { locale } = useIntl();
  const strings = getShellStrings(locale);
  const entry = findEntry(book.id);
  const chapters = entry?.chapters ?? [];
  return (
    <div className={styles.reading}>
      <nav className={styles.crumbs} aria-label={strings.libraryLocation}>
        <Link to="/books/pick">{strings.books}</Link>
        {collectionPath(entry?.collection ?? "", locale).map(
          ({ id, title }) => (
            <span key={id}>
              <span aria-hidden="true">/</span>
              <Link to={`/books/pick/${id}`}>{title}</Link>
            </span>
          ),
        )}
      </nav>
      <strong>{book.title}</strong>
      {chapters.length > 1 && (
        <select
          className={styles.chapter}
          aria-label={strings.chapter}
          value=""
          onChange={(event) => {
            const chapter = chapters.find(
              ({ id }) => id === event.currentTarget.value,
            );
            if (chapter != null) {
              onChapter(chapter.paragraphIndex);
            }
          }}
        >
          <option value="" disabled={true}>
            {strings.chapter}
          </option>
          {chapters.map(({ id, title }) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      )}
      <Link
        className={styles.change}
        to={entry != null ? `/books/pick/${entry.collection}` : "/books/pick"}
      >
        {strings.changeBook}
      </Link>
    </div>
  );
}
