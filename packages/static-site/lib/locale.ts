import { allLocales, getDir, type LocaleId, selectLocale } from "@keybr/intl";
import { type PageData } from "@keybr/pages-shared";
import { getShellStrings } from "./strings.ts";

export const localeStorageKey = "static-site.locale";

type ReadableStorage = Pick<Storage, "getItem">;
type WritableStorage = Pick<Storage, "setItem">;

/** All UI languages included in the build. */
export const availableLocales: readonly LocaleId[] = allLocales;

/**
 * Picks the initial UI locale: a valid stored choice, else the best match for
 * the browser languages, else the default locale.
 */
export function initialLocale(
  storage: ReadableStorage | null,
  languages: readonly string[],
): LocaleId {
  const stored = readStoredLocale(storage);
  if (stored != null) {
    return stored;
  }
  return selectLocale(matchLanguages(languages));
}

export function readStoredLocale(
  storage: ReadableStorage | null,
): LocaleId | null {
  try {
    const value = storage?.getItem(localeStorageKey);
    if (value != null && allLocales.includes(value)) {
      return value;
    }
  } catch {
    // Storage may be unavailable.
  }
  return null;
}

export function storeLocale(
  storage: WritableStorage | null,
  locale: LocaleId,
): void {
  try {
    storage?.setItem(localeStorageKey, locale);
  } catch {
    // Storage may be unavailable.
  }
}

function matchLanguages(
  languages: readonly string[],
): (...locales: readonly string[]) => string | null {
  return (...available) => {
    for (const language of languages) {
      let locale: Intl.Locale;
      try {
        locale = new Intl.Locale(language);
      } catch {
        continue;
      }
      const maximized = locale.maximize();
      const candidates = [
        locale.region != null ? `${locale.language}-${locale.region}` : null,
        `${maximized.language}-${maximized.region}`,
        locale.language,
      ];
      for (const candidate of candidates) {
        if (candidate != null && available.includes(candidate)) {
          return candidate;
        }
      }
    }
    return null;
  };
}

/** Anonymous page data, see design D6. */
export function createPageData(locale: LocaleId): PageData {
  return {
    base: "",
    locale,
    user: null,
    publicUser: {
      id: null,
      name: getShellStrings(locale).anonymous,
      imageUrl: null,
    },
    settings: null,
  };
}

/** Sets `lang` and `dir` on the document element. */
export function applyLocaleAttributes(
  element: HTMLElement,
  locale: LocaleId,
): void {
  element.setAttribute("lang", locale);
  element.setAttribute("dir", getDir(locale));
}
