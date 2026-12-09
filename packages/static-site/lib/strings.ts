import { type LocaleId } from "@keybr/intl";

/**
 * Texts added by the static app shell. These are deliberately not react-intl
 * messages, see design decision D8.
 */
export type ShellStrings = {
  readonly sourceCode: string;
  readonly modification: string;
  readonly language: string;
  readonly anonymous: string;
};

const en: ShellStrings = {
  sourceCode: "Source code",
  modification: "Modified version of keybr.com · AGPL-3.0",
  language: "Language",
  anonymous: "Anonymous",
};

const de: ShellStrings = {
  sourceCode: "Quellcode",
  modification: "Geänderte Version von keybr.com · AGPL-3.0",
  language: "Sprache",
  anonymous: "Anonym",
};

const table: Readonly<Record<LocaleId, ShellStrings>> = { en, de };

/** Returns the shell texts for the locale, falling back to English. */
export function getShellStrings(locale: LocaleId): ShellStrings {
  return table[locale] ?? en;
}
