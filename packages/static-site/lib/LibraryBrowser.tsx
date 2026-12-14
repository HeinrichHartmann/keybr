import { type Book } from "@keybr/content";
import { KeyboardOptions } from "@keybr/keyboard";
import { ScreenFrame } from "@keybr/pages-shared";
import { useSettings } from "@keybr/settings";
import { Icon } from "@keybr/widget";
import { mdiArrowRight, mdiFolderOutline, mdiMagnify } from "@mdi/js";
import { useIntl } from "react-intl";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import {
  childCollections,
  collectionHref,
  collectionPath,
  collectionTitle,
  inCollection,
  type LibraryText,
  libraryTexts,
  searchLibrary,
} from "./collections.ts";
import { CustomShelf } from "./CustomShelf.tsx";
import { selectBook, selectedBook } from "./library.ts";
import * as styles from "./LibraryBrowser.module.less";
import { getShellStrings } from "./strings.ts";

export function LibraryBreadcrumbs({
  collection = "",
}: {
  readonly collection?: string;
}) {
  const { locale } = useIntl();
  const strings = getShellStrings(locale);
  return (
    <nav className={styles.breadcrumbs} aria-label={strings.libraryLocation}>
      <Link to={collectionHref()}>{strings.books}</Link>
      {collectionPath(collection, locale).map(({ id, title }) => (
        <span key={id}>
          <span aria-hidden="true">/</span>
          <Link to={collectionHref(id)}>{title}</Link>
        </span>
      ))}
    </nav>
  );
}

export function LibraryBrowser() {
  const { locale } = useIntl();
  const strings = getShellStrings(locale);
  const { settings, updateSettings } = useSettings();
  const { language } = KeyboardOptions.from(settings);
  const texts = libraryTexts(language);
  const collection = (useParams()["*"] ?? "").replace(/\/$/, "");
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const searching = query.trim().length > 0;
  const all = collection === "all";
  const navigate = useNavigate();
  const resume = selectedBook(settings, language);
  const open = (book: Book) => {
    updateSettings(selectBook(settings, book));
    navigate("/books");
  };
  const groups = childCollections(texts, collection);
  const direct = texts.filter((text) => text.entry.collection === collection);
  const results = searching
    ? searchLibrary(texts, query, locale)
    : all
      ? texts
      : direct;
  return (
    <ScreenFrame
      title={
        searching
          ? strings.searchResults
          : all
            ? strings.allTexts
            : collection
              ? collectionTitle(collection, locale)
              : strings.books
      }
      context={
        collection && <LibraryBreadcrumbs collection={all ? "" : collection} />
      }
      toolbar={
        <>
          <label className={styles.search}>
            <Icon shape={mdiMagnify} />
            <input
              type="search"
              aria-label={strings.searchLibrary}
              title={strings.searchLibrary}
              placeholder={strings.searchLibrary}
              value={query}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setParams(value ? { q: value } : {}, { replace: true });
              }}
            />
          </label>
          {!all && (
            <Link
              className={styles.link}
              title={strings.allTexts}
              to={collectionHref("all")}
            >
              {strings.allTexts} <span aria-hidden="true">↗</span>
            </Link>
          )}
        </>
      }
    >
      <div className={styles.library}>
        <p className={styles.intro}>{strings.libraryIntro}</p>
        {!collection && !searching && resume && (
          <button className={styles.resume} onClick={() => open(resume)}>
            <img src={resume.coverImage} alt="" />
            <span className={styles.resumeDescription}>
              <small>{strings.continueReading}</small>
              <strong>{resume.title}</strong>
              <span>{resume.author}</span>
            </span>
            <span className={styles.resumeAction}>
              {strings.resume}
              <Icon shape={mdiArrowRight} />
            </span>
          </button>
        )}
        {results.length > 0 && (
          <TextList texts={results} onOpen={open} showPath={searching || all} />
        )}
        {!searching &&
          !all &&
          groups.map((id) => {
            const members = texts.filter((text) => inCollection(text, id));
            return (
              <section className={styles.collection} key={id}>
                <header className={styles.collectionHeading}>
                  <h2>
                    <Icon shape={mdiFolderOutline} />
                    <Link to={collectionHref(id)}>
                      {collectionTitle(id, locale)}
                    </Link>
                    <span className={styles.collectionCount}>
                      {members.length}
                    </span>
                  </h2>
                  {members.length > 4 && (
                    <Link to={collectionHref(id)}>
                      {strings.seeAll} <span aria-hidden="true">→</span>
                    </Link>
                  )}
                </header>
                <TextList
                  texts={members.slice(0, 4)}
                  onOpen={open}
                  showPath={false}
                />
              </section>
            );
          })}
        {(searching
          ? results.length === 0
          : all
            ? texts.length === 0
            : results.length === 0 && groups.length === 0) && (
          <p className={styles.empty}>
            {searching ? strings.noSearchResults : strings.emptyLibrary}
          </p>
        )}
        {!collection && !searching && <CustomShelf />}
      </div>
    </ScreenFrame>
  );
}

function TextList({
  texts,
  onOpen,
  showPath,
}: {
  readonly texts: readonly LibraryText[];
  readonly onOpen: (book: Book) => void;
  readonly showPath: boolean;
}) {
  const { locale } = useIntl();
  return (
    <ul className={styles.list}>
      {texts.map(({ book, entry }) => (
        <li key={book.id}>
          <button className={styles.text} onClick={() => onOpen(book)}>
            <img src={book.coverImage} alt="" loading="lazy" />
            <span className={styles.description}>
              <strong>{entry.title}</strong>
              <span>{entry.edition ?? entry.author}</span>
              {showPath && (
                <small>
                  {collectionPath(entry.collection, locale)
                    .map(({ title }) => title)
                    .join(" › ")}
                </small>
              )}
            </span>
            <Icon shape={mdiArrowRight} />
          </button>
        </li>
      ))}
    </ul>
  );
}
