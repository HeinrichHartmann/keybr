import { type LocaleId } from "@keybr/intl";

/**
 * Texts added by the static app shell. These are deliberately not react-intl
 * messages, see design decision D8.
 */
export type ShellStrings = {
  readonly customText: string;
  readonly pasteText: string;
  readonly pastTexts: string;
  readonly noPastTexts: string;
  readonly guided: string;
  readonly books: string;
  readonly words: string;
  readonly changeBook: string;
  readonly emptyLibrary: string;
  readonly libraryIntro: string;
  readonly libraryLocation: string;
  readonly allTexts: string;
  readonly searchLibrary: string;
  readonly searchResults: string;
  readonly noSearchResults: string;
  readonly continueReading: string;
  readonly resume: string;
  readonly seeAll: string;
  readonly chapter: string;
  readonly sourceCode: string;
  readonly modification: string;
  readonly language: string;
  readonly anonymous: string;
};

const en: ShellStrings = {
  customText: "Custom Text",
  pasteText: "Paste your text here",
  pastTexts: "Past texts",
  noPastTexts: "No past texts yet.",
  guided: "Guided lessons",
  books: "Library",
  words: "Common words",
  changeBook: "Choose another text",
  emptyLibrary: "No texts are available here for this typing language.",
  libraryIntro: "Books, poems and songs. Choose a text and start typing.",
  libraryLocation: "Library location",
  allTexts: "All texts",
  searchLibrary: "Search the library by title, author or collection…",
  searchResults: "Search results",
  noSearchResults:
    "No matching texts. Try another title, author or collection.",
  continueReading: "Continue reading",
  resume: "Resume",
  seeAll: "See all",
  chapter: "Jump to chapter…",
  sourceCode: "Source code",
  modification: "Modified version of keybr.com · AGPL-3.0",
  language: "Language",
  anonymous: "Anonymous",
};

const de: ShellStrings = {
  customText: "Eigener Text",
  pasteText: "Text hier einfügen",
  pastTexts: "Frühere Texte",
  noPastTexts: "Noch keine früheren Texte.",
  guided: "Geführte Lektionen",
  books: "Bibliothek",
  words: "Häufige Wörter",
  changeBook: "Anderen Text auswählen",
  emptyLibrary: "Hier sind keine Texte für diese Schreibsprache verfügbar.",
  libraryIntro: "Bücher, Gedichte und Lieder. Text auswählen und losschreiben.",
  libraryLocation: "Bibliothekspfad",
  allTexts: "Alle Texte",
  searchLibrary: "Bibliothek nach Titel, Autor oder Sammlung durchsuchen…",
  searchResults: "Suchergebnisse",
  noSearchResults:
    "Keine passenden Texte. Versuche einen anderen Titel, Autor oder eine Sammlung.",
  continueReading: "Weiterlesen",
  resume: "Fortsetzen",
  seeAll: "Alle anzeigen",
  chapter: "Zu Kapitel springen…",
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
