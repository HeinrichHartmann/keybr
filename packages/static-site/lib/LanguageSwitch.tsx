import { useCommands } from "@keybr/commands";
import { type LocaleId, useIntlDisplayNames } from "@keybr/intl";
import { KeyboardOptions } from "@keybr/keyboard";
import { usePageData } from "@keybr/pages-shared";
import { useSettings } from "@keybr/settings";
import { useCallback, useEffect } from "react";
import { useIntl } from "react-intl";
import { applySetup, findSetup, languageSetups } from "./language-setups.ts";
import { readStoredLocale } from "./locale.ts";
import { useLocaleControl } from "./LocaleContext.tsx";

/**
 * Returns a function that switches to a language setup: the UI language,
 * the typing language, the layout and the books, in one step.
 */
export function useSwitchLanguage(): (id: string) => void {
  const { settings, updateSettings } = useSettings();
  const { setLocale } = useLocaleControl();
  return useCallback(
    (id) => {
      const setup = findSetup(id);
      if (setup != null) {
        updateSettings(applySetup(settings, setup));
      }
      setLocale(setup?.locale ?? id);
    },
    [settings, updateSettings, setLocale],
  );
}

/**
 * On a first visit (no valid stored choice), applies the setup of the
 * initial locale once, so that a German browser starts with German lessons.
 */
export function FirstVisitLanguage({
  storage = safeLocalStorage(),
}: {
  readonly storage?: Pick<Storage, "getItem"> | null;
}) {
  const { locale } = usePageData();
  const switchLanguage = useSwitchLanguage();
  useEffect(() => {
    if (readStoredLocale(storage) == null) {
      switchLanguage(locale);
    }
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function safeLocalStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * `set-language <name>` (Ctrl+J s l): the same switch as the language
 * dropdown, by the language's own name.
 */
export function LanguageCommands() {
  const { locale } = usePageData();
  const { available } = useLocaleControl();
  const { settings } = useSettings();
  const switchLanguage = useSwitchLanguage();
  const { formatLocalLanguageName } = useIntlDisplayNames();
  const de = useIntl().locale.startsWith("de");
  const names = available.map((id) => formatLocalLanguageName(id as LocaleId));
  const { language } = KeyboardOptions.from(settings);
  const current =
    languageSetups.find((setup) => setup.language === language)?.id ?? locale;
  useCommands([
    {
      name: "set-language",
      leader: "sl",
      description: de
        ? "Sprache wählen (Oberfläche, Texte, Tastatur)"
        : "Choose the language (interface, texts, keyboard)",
      enabled: available.length > 1,
      argument: {
        label: de ? "Sprache" : "language",
        values: () => names,
        current: names[available.indexOf(current)],
      },
      run: (name) => {
        const id = available[names.indexOf(name ?? "")];
        if (id != null && id !== current) switchLanguage(id);
      },
    },
  ]);
  return null;
}
