import { type LocaleId } from "@keybr/intl";
import { createContext, useContext } from "react";

export type LocaleControl = {
  readonly available: readonly LocaleId[];
  readonly setLocale: (locale: LocaleId) => void;
};

export const LocaleControlContext = createContext<LocaleControl>({
  available: [],
  setLocale: () => {},
});

export function useLocaleControl(): LocaleControl {
  return useContext(LocaleControlContext);
}
