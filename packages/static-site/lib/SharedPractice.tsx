import { KeyboardOptions } from "@keybr/keyboard";
import { lessonProps } from "@keybr/lesson";
import { LoadingProgress } from "@keybr/pages-shared";
import { useSettings } from "@keybr/settings";
import {
  createContext,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAppearance } from "./AppearanceWorkspace.tsx";
import { bookmarks } from "./bookmarks.ts";
import { applySetup, findSetup } from "./language-setups.ts";
import { selectBook } from "./library.ts";
import { useLocaleControl } from "./LocaleContext.tsx";
import { resolvePracticeLink } from "./practice-link.ts";

export const BookSession = createContext<string | null>(null);

export function BookPracticeRoute({ children }: { children: ReactNode }) {
  const { search, state } = useLocation();
  // Only replacements from this mounted reader describe already-applied state.
  // A reload, pasted link or return from another screen must restore the verse.
  const [session] = useState(() => Math.random().toString(36).slice(2));
  if (search && state?.bookSession !== session) return <SharedPractice />;
  return (
    <BookSession.Provider value={session}>{children}</BookSession.Provider>
  );
}

export function SharedPractice() {
  const { pathname, search } = useLocation();
  return (
    <Destination
      key={pathname + search}
      path={pathname.replace(/\/$/, "")}
      search={search}
    />
  );
}

function Destination({ path, search }: { path: string; search: string }) {
  const { settings, updateSettings } = useSettings();
  const { select } = useAppearance();
  const { setLocale } = useLocaleControl();
  const navigate = useNavigate();
  const applied = useRef(false);
  const [link, setLink] =
    useState<Awaited<ReturnType<typeof resolvePracticeLink>>>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    let active = true;
    resolvePracticeLink(path, search).then(
      (value) => {
        if (active) setLink(value);
      },
      (reason: unknown) => {
        if (active) setError(String(reason));
      },
    );
    return () => {
      active = false;
    };
  }, [path, search]);
  useEffect(() => {
    if (!link || applied.current) return;
    applied.current = true;
    const { book, theme, index } = link;
    const setup =
      link.setup ??
      (book && KeyboardOptions.from(settings).language !== book.language
        ? findSetup(book.language.id)
        : null);
    let next = setup ? applySetup(settings, setup) : settings;
    if (book) {
      if (KeyboardOptions.from(next).language !== book.language)
        next = KeyboardOptions.from(next)
          .withLanguage(book.language)
          .save(next);
      next = selectBook(next, book).set(
        lessonProps.books.paragraphIndex,
        index,
      );
      bookmarks.reset(book, index);
    }
    if (theme) select(theme, next);
    else if (next !== settings) updateSettings(next);
    if (setup) setLocale(setup.locale ?? setup.id);
    void navigate(book ? "/books" : "/guided", { replace: true });
  }, [link, settings, updateSettings, select, setLocale, navigate]);
  if (error)
    return (
      <section>
        <p role="alert">{error}</p>
        <Link to="/books/pick">Library / Bibliothek</Link>
      </section>
    );
  return <LoadingProgress />;
}
