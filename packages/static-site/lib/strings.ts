import { type LocaleId } from "@keybr/intl";

/**
 * Texts added by the static app shell. These are deliberately not react-intl
 * messages, see design decision D8.
 */
export type ShellStrings = {
  readonly nothingTypeable: string;
  readonly removeText: string;
  readonly copyText: string;
  /** `{name}` is replaced by the title of the text. */
  readonly copiedText: string;
  readonly copyFailed: string;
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
  readonly pickAvatar: string;
  /** `{name}` is replaced by the name of the profile. */
  readonly hello: string;
  readonly switchTo: string;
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
  readonly scratchPad: string;
  readonly scratchEmpty: string;
  readonly saveToLibrary: string;
  readonly back: string;
  readonly backToLibrary: string;
  readonly textName: string;
  readonly savedToLibrary: string;
  readonly customShelf: string;
  readonly customShelfNote: string;
  readonly noCustomTexts: string;
  readonly importTexts: string;
  readonly importFile: string;
  readonly importLink: string;
  readonly linkPlaceholder: string;
  readonly importAction: string;
  readonly importing: string;
  /** `{count}` is replaced by the number of texts. */
  readonly imported: string;
  /** `{name}` is replaced by the title. */
  readonly updated: string;
  readonly importBlocked: string;
  /** `{message}` is replaced by the error. */
  readonly importFailed: string;
  readonly formatHelp: string;
  readonly formatHelpText: string;
  readonly updateText: string;
  /** `{name}` is replaced by the title. */
  readonly confirmDeleteText: string;
};

const en: ShellStrings = {
  nothingTypeable:
    "Nothing to type in this text. Check that it has letters your keyboard can type, then paste again.",
  removeText: "Remove",
  copyText: "Copy",
  copiedText:
    "Copied {name}. Paste it anywhere in the app, in any profile, to open it on the scratch pad.",
  copyFailed:
    "Could not copy: the browser did not allow access to the clipboard.",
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
  manageProfiles: "Manage profiles",
  hello: "Hi, {name}!",
  switchTo: "Switch to",
  pickAvatar: "Pick a picture",
  defaultProfileName: "Default",
  profilesNote:
    "Each profile keeps its own settings, progress and reading positions. Everything is stored only in this browser: there is no account and no password, anyone can switch to any profile, and clearing the browser data deletes all profiles.",
  profileInUse: "Typing now",
  switchProfile: "Switch",
  renameProfile: "Click to rename",
  saveName: "Save",
  cancel: "Cancel",
  removeProfile: "Delete",
  confirmRemoveProfile:
    "Delete the profile {name} with all its settings and progress? This cannot be undone.",
  newProfileName: "Name of a new profile",
  addProfile: "Add profile",
  scratchPad: "Scratch pad",
  scratchEmpty:
    "Paste a text anywhere in the app to type it here, one paragraph at a time.",
  saveToLibrary: "Save to library",
  back: "Back",
  backToLibrary: "Back to the library",
  textName: "Name of the text",
  savedToLibrary: "Saved to the Custom shelf of the library.",
  customShelf: "Custom",
  customShelfNote:
    "Your own texts. They are stored only in this browser, for this profile; clearing the browser data deletes them.",
  noCustomTexts:
    "No texts yet. Import a file or a link, or paste a text anywhere and save it to the library.",
  importTexts: "Import…",
  importFile: "From a file",
  importLink: "From a link",
  linkPlaceholder: "https://gist.github.com/… or a GitHub file or folder",
  importAction: "Import",
  importing: "Importing…",
  imported: "{count} added to the Custom shelf.",
  updated: "{name} is up to date.",
  importBlocked:
    "This site does not let other sites read its files. Download the file and import it from your computer.",
  importFailed: "Could not import: {message}",
  formatHelp: "Text format",
  formatHelpText:
    "Plain text or Markdown (.md, .txt). A line starting with # begins a chapter, a blank line separates paragraphs, and long paragraphs are split at sentence ends. Optional front matter between two --- lines sets the title. A link can point to a file, a GitHub file or folder, a gist, or a GitHub Pages site.",
  updateText: "Update",
  confirmDeleteText: "Delete {name} from the Custom shelf?",
};

const de: ShellStrings = {
  nothingTypeable:
    "In diesem Text gibt es nichts zu schreiben. Prüfe, ob er Buchstaben enthält, die deine Tastatur kennt, und füge ihn erneut ein.",
  removeText: "Entfernen",
  copyText: "Kopieren",
  copiedText:
    "{name} kopiert. Irgendwo in der App einfügen, in jedem Profil, um den Text auf dem Notizblock zu öffnen.",
  copyFailed:
    "Kopieren fehlgeschlagen: Der Browser erlaubt keinen Zugriff auf die Zwischenablage.",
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
  manageProfiles: "Profile verwalten",
  hello: "Hallo, {name}!",
  switchTo: "Wechseln zu",
  pickAvatar: "Bild wählen",
  defaultProfileName: "Standard",
  profilesNote:
    "Jedes Profil hat eigene Einstellungen, eigenen Fortschritt und eigene Lesepositionen. Alles bleibt nur in diesem Browser: Es gibt kein Konto und kein Passwort, jeder kann zu jedem Profil wechseln, und wenn die Browserdaten gelöscht werden, sind alle Profile weg.",
  profileInUse: "Tippt gerade",
  switchProfile: "Wechseln",
  renameProfile: "Zum Umbenennen klicken",
  saveName: "Speichern",
  cancel: "Abbrechen",
  removeProfile: "Löschen",
  confirmRemoveProfile:
    "Das Profil {name} mit allen Einstellungen und allem Fortschritt löschen? Das lässt sich nicht rückgängig machen.",
  newProfileName: "Name eines neuen Profils",
  addProfile: "Profil hinzufügen",
  scratchPad: "Notizblock",
  scratchEmpty:
    "Füge irgendwo in der App einen Text ein, um ihn hier Absatz für Absatz abzutippen.",
  saveToLibrary: "In die Bibliothek",
  back: "Zurück",
  backToLibrary: "Zurück zur Bibliothek",
  textName: "Name des Textes",
  savedToLibrary: "Im Regal „Eigene Texte“ der Bibliothek gespeichert.",
  customShelf: "Eigene Texte",
  customShelfNote:
    "Deine eigenen Texte. Sie bleiben nur in diesem Browser, für dieses Profil; wenn die Browserdaten gelöscht werden, sind sie weg.",
  noCustomTexts:
    "Noch keine Texte. Importiere eine Datei oder einen Link, oder füge irgendwo einen Text ein und speichere ihn in der Bibliothek.",
  importTexts: "Importieren…",
  importFile: "Aus einer Datei",
  importLink: "Von einem Link",
  linkPlaceholder:
    "https://gist.github.com/… oder eine GitHub-Datei oder ein Ordner",
  importAction: "Importieren",
  importing: "Wird importiert…",
  imported: "{count} zu „Eigene Texte“ hinzugefügt.",
  updated: "{name} ist aktuell.",
  importBlocked:
    "Diese Seite erlaubt anderen Seiten nicht, ihre Dateien zu lesen. Lade die Datei herunter und importiere sie von deinem Computer.",
  importFailed: "Import fehlgeschlagen: {message}",
  formatHelp: "Textformat",
  formatHelpText:
    "Text oder Markdown (.md, .txt). Eine Zeile mit # am Anfang beginnt ein Kapitel, eine Leerzeile trennt Absätze, lange Absätze werden an Satzenden geteilt. Ein optionaler Kopf zwischen zwei Zeilen mit --- setzt den Titel. Ein Link kann auf eine Datei, eine GitHub-Datei oder einen Ordner, ein Gist oder eine GitHub-Pages-Seite zeigen.",
  updateText: "Aktualisieren",
  confirmDeleteText: "{name} aus „Eigene Texte“ löschen?",
};

const table: Readonly<Record<LocaleId, ShellStrings>> = { en, de };

/** Returns the shell texts for the locale, falling back to English. */
export function getShellStrings(locale: LocaleId): ShellStrings {
  return table[locale] ?? en;
}
