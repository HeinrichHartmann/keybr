import { type LocaleId } from "@keybr/intl";
import { usePageData } from "@keybr/pages-shared";
import { useSettings } from "@keybr/settings";
import { useCallback, useEffect } from "react";
import { applySetup, findSetup } from "./language-setups.ts";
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
