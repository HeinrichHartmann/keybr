import {
  defaultLocale,
  getDir,
  type LocaleId,
  selectLocale,
} from "@keybr/intl";
import { type PageData } from "@keybr/pages-shared";
import { languageSetups } from "./language-setups.ts";
import { getShellStrings } from "./strings.ts";

export const localeStorageKey = "static-site.locale";

type ReadableStorage = Pick<Storage, "getItem">;
type WritableStorage = Pick<Storage, "setItem">;

/** The UI languages offered by the build: those of the language setups. */
export const availableLocales: readonly LocaleId[] = [
  ...new Set(languageSetups.map((setup) => setup.locale ?? setup.id)),
];

/** The choices of the language dropdown: the ids of the language setups. */
export const setupIds: readonly string[] = languageSetups.map(
  (setup) => setup.id,
);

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
  const match = matchLanguages(languages);
  // Consider only the offered languages, so that a browser preferring
  // `["fr", "de"]` gets German rather than the unavailable French.
  const selected = selectLocale((...keys) =>
    match(
      ...keys.filter((key) => availableLocales.includes(key.split("-")[0])),
    ),
  );
  return availableLocales.includes(selected) ? selected : defaultLocale;
}

export function readStoredLocale(
  storage: ReadableStorage | null,
): LocaleId | null {
  try {
    const value = storage?.getItem(localeStorageKey);
    if (value != null && availableLocales.includes(value)) {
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
