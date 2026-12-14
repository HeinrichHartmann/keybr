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
  readonly nothingTypeable: string;
  readonly notSaved: string;
  readonly practiceText: string;
  readonly startTyping: string;
  readonly removeText: string;
  readonly pasteAnother: string;
  readonly practiceAgain: string;
  readonly textDone: string;
  readonly passage: string;
  readonly guided: string;
  readonly books: string;
  readonly words: string;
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
  readonly whoIsTyping: string;
  readonly manageProfiles: string;
  readonly defaultProfileName: string;
  readonly profilesNote: string;
  readonly profileInUse: string;
  readonly switchProfile: string;
  readonly renameProfile: string;
  readonly saveName: string;
  readonly cancel: string;
  readonly removeProfile: string;
  /** `{name}` is replaced by the name of the profile. */
  readonly confirmRemoveProfile: string;
  readonly newProfileName: string;
  readonly addProfile: string;
};

const en: ShellStrings = {
  customText: "Custom Text",
  pasteText: "Paste your text here",
  pastTexts: "Past texts",
  noPastTexts: "No past texts yet.",
  nothingTypeable:
    "Nothing to type in this text. Check that it has letters your keyboard can type, then paste again.",
  notSaved: "This text could not be saved in this browser.",
  practiceText: "Practice",
  startTyping: "Start typing",
  removeText: "Remove",
  pasteAnother: "Paste another text",
  practiceAgain: "Practice again",
  textDone: "You have typed the whole text.",
  passage: "Passage",
  guided: "Guided lessons",
  books: "Library",
  words: "Common words",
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
  whoIsTyping: "Who is typing?",
  manageProfiles: "Add, rename or delete profiles",
  defaultProfileName: "Me",
  profilesNote:
    "Each profile keeps its own settings, progress and reading positions. Everything is stored only in this browser: there is no account and no password, anyone can switch to any profile, and clearing the browser data deletes all profiles.",
  profileInUse: "Typing now",
  switchProfile: "Switch",
  renameProfile: "Rename",
  saveName: "Save",
  cancel: "Cancel",
  removeProfile: "Delete",
  confirmRemoveProfile:
    "Delete the profile {name} with all its settings and progress? This cannot be undone.",
  newProfileName: "Name of a new profile",
  addProfile: "Add profile",
};

const de: ShellStrings = {
  customText: "Eigener Text",
  pasteText: "Text hier einfügen",
  pastTexts: "Frühere Texte",
  noPastTexts: "Noch keine früheren Texte.",
  nothingTypeable:
    "In diesem Text gibt es nichts zu schreiben. Prüfe, ob er Buchstaben enthält, die deine Tastatur kennt, und füge ihn erneut ein.",
  notSaved: "Dieser Text konnte in diesem Browser nicht gespeichert werden.",
  practiceText: "Üben",
  startTyping: "Losschreiben",
  removeText: "Entfernen",
  pasteAnother: "Anderen Text einfügen",
  practiceAgain: "Nochmal üben",
  textDone: "Du hast den ganzen Text geschrieben.",
  passage: "Abschnitt",
  guided: "Geführte Lektionen",
  books: "Bibliothek",
  words: "Häufige Wörter",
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
  whoIsTyping: "Wer tippt?",
  manageProfiles: "Profile hinzufügen, umbenennen oder löschen",
  defaultProfileName: "Ich",
  profilesNote:
    "Jedes Profil hat eigene Einstellungen, eigenen Fortschritt und eigene Lesepositionen. Alles bleibt nur in diesem Browser: Es gibt kein Konto und kein Passwort, jeder kann zu jedem Profil wechseln, und wenn die Browserdaten gelöscht werden, sind alle Profile weg.",
  profileInUse: "Tippt gerade",
  switchProfile: "Wechseln",
  renameProfile: "Umbenennen",
  saveName: "Speichern",
  cancel: "Abbrechen",
  removeProfile: "Löschen",
  confirmRemoveProfile:
    "Das Profil {name} mit allen Einstellungen und allem Fortschritt löschen? Das lässt sich nicht rückgängig machen.",
  newProfileName: "Name eines neuen Profils",
  addProfile: "Profil hinzufügen",
};

const table: Readonly<Record<LocaleId, ShellStrings>> = { en, de };

/** Returns the shell texts for the locale, falling back to English. */
export function getShellStrings(locale: LocaleId): ShellStrings {
  return table[locale] ?? en;
}
