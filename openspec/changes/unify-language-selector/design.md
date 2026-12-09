# Design

## Context

Current state in `packages/static-site/lib/` (from `add-static-site-build`):

- `locale.ts`: `availableLocales = allLocales` (all ~40 UI locales); the UI
  locale is stored under `static-site.locale`; `initialLocale()` uses the
  stored value, else `navigator.languages` via `selectLocale`, else `en`.
- `LocaleContext.tsx`: `LocaleControlContext { available, setLocale }`,
  provided in `App` *above* `IntlLoader` and `SettingsLoader`.
- `NavMenu.tsx`: a native `<select>` over `available`, calling
  `setLocale`. `NavMenu` is rendered inside `Template`, which is inside
  `SettingsLoader`, so it can use `useSettings()`.
- User settings (typing language, layout, books, typing test source) live in
  upstream's `Settings` object, read and written through
  `useSettings().{settings, updateSettings}` and persisted by upstream's
  `SettingsLoader` to localStorage.

Relevant upstream APIs (public, unchanged):

- `@keybr/keyboard`: `Language.EN/DE`, `Layout.EN_US/DE_DE`,
  `KeyboardOptions.from(settings).withLanguage(l).withLayout(layout).save(settings)`
  — sets language, layout, and the layout's first geometry and zones.
- `@keybr/lesson`: `lessonProps.books.book`, `lessonProps.books.paragraphIndex`.
- `@keybr/content`: `Book.EN_ALICE_WONDERLAND`, `Book.DE_ALICE_WONDERLAND`.
- `@keybr/page-typing-test` does **not** export `typingTestProps`; only the
  page is exported.

## Goals / Non-Goals

**Goals:**
- One switch for UI language + typing language + layout + books.
- A tiny, explicit, curated list (English, German).
- No upstream file changes.

**Non-Goals:**
- Reflecting settings-dialog changes back into the selector.
- Generic "intersection of all languages" logic.

## Decisions

### D1. A curated setup table instead of a computed intersection

New `lib/language-setups.ts`:

```ts
export type LanguageSetup = {
  readonly id: LocaleId;          // UI locale, also the stored choice
  readonly language: Language;    // typing language
  readonly layout: Layout;        // keyboard layout
  readonly book: Book | null;     // book for book lessons and typing test
};
export const languageSetups: readonly LanguageSetup[] = [
  { id: "en", language: Language.EN, layout: Layout.EN_US, book: Book.EN_ALICE_WONDERLAND },
  { id: "de", language: Language.DE, layout: Layout.DE_DE, book: Book.DE_ALICE_WONDERLAND },
];
```

`availableLocales` becomes `languageSetups.map((s) => s.id)`, so storage
validation, browser matching (`initialLocale`) and the selector all use the
curated list without further changes. A unit test asserts that every setup's
`id` is in `allLocales`, its layout belongs to its language
(`layout.language === language` or same script) and its book (if any) has
that language — so a future entry cannot be half-configured.

*Alternative:* computing UI ∩ typing languages and using upstream's
`withLanguage` default layout. Rejected: the user wants only sensible setups
and a short list; explicit entries also pin the layout (e.g. German → QWERTZ
regardless of upstream's ordering).

### D2. Applying a setup to settings: one pure function

`applySetup(settings: Settings, setup: LanguageSetup): Settings` in
`language-setups.ts`:

1. `KeyboardOptions.from(settings).withLanguage(setup.language).withLayout(setup.layout).save(settings)`
   (upstream's own way; also resets geometry/zones to the layout's first).
2. Typing test word language: `typingTest.textSource.language` ← language.
3. If `setup.book != null`: `lesson.books.book` ← book and
   `lesson.books.paragraphIndex` ← 0; `typingTest.book` ← book and
   `typingTest.book.paragraphIndex` ← 0 (only when the book changes, so
   re-selecting the same language keeps the reading position).
4. Lesson type and all other settings are untouched.

Pure and unit-testable on a `Settings` object.

### D3. Typing test settings without upstream export

`typingTestProps` is not exported by `@keybr/page-typing-test`. We define
fork-local props with the **same keys and types** in `language-setups.ts`:
`itemProp("typingTest.textSource.language", Language.ALL, Language.EN)`,
`itemProp("typingTest.book", Book.ALL, Book.EN_ALICE_WONDERLAND)`,
`numberProp("typingTest.book.paragraphIndex", 0, { min: 0, max: 1000 })`.
A unit test reads `packages/page-typing-test/lib/settings.ts` as text and
asserts these three key strings still occur, so an upstream rename fails our
tests instead of silently doing nothing. Documented in `docs/fork.md` as a
coupling to re-check after upstream merges.

*Alternative:* exporting `typingTestProps` upstream. Rejected: upstream edit.

### D4. Where the switch happens

`NavMenu`'s selector calls a new hook `useSwitchLanguage()` (in
`lib/LanguageSwitch.tsx`), which does
`updateSettings(applySetup(settings, setup))` and `setLocale(setup.id)`
together. It lives below `SettingsLoader`, so `useSettings()` is available;
`setLocale` comes from the existing `LocaleControlContext`.

### D5. First visit

A small component `FirstVisitLanguage` rendered once inside
`SettingsLoader` (in `App`, next to the routes): if no valid choice is stored
(`readStoredLocale()` is null), it applies the setup for the current locale
(which `initialLocale` derived from the browser, or English) via
`applySetup` and stores the locale. Runs once on mount; after that the stored
choice exists, so it never overrides later settings-dialog changes.

### D6. Selector display

The selector shows the setups' names via the existing
`formatLocalLanguageName(id)`; with two entries it is still shown (the
"hide if one" logic stays for completeness).

## Risks / Trade-offs

- [Existing users of the deployed site never used the selector, so on the
  first visit after the update their typing settings get the browser's setup
  once] → Acceptable for a family deployment; noted in the proposal.
- [Upstream renames typing test setting keys] → Key-string test (D3).
- [Upstream renames `Layout.DE_DE` or books] → Compile error in our package,
  caught by `npm run compile`/tests.
- [Setting language and layout together while a lesson is running] → Same as
  upstream's settings dialog: the lesson restarts with the new settings.

## Migration Plan

Merge → GitHub Pages redeploys. Rollback: revert the merge commit.
Prerequisite: archive `add-static-site-build` first (its spec is modified
here).

## Upstream merge impact

Only new files and edits inside `packages/static-site/` plus
`docs/fork.md`; no upstream file changes. The coupling to upstream setting
keys is guarded by a test (D3).

## Implementation notes

- The delta spec had to re-state the scenarios of the main requirement that
  the MODIFIED block replaces (`openspec validate` refused the archive
  otherwise). The old scenarios "Unsupported browser language", "Switching the
  UI language", "All included languages are offered" and "Selector hidden with
  a single language" were kept by name with updated wording; "UI language does
  not change typing material" now states that settings dialog changes do not
  change the UI language.
- Browser matching in `initialLocale` considers only the offered languages, so
  a browser preferring `["fr", "de"]` gets German; `selectLocale` alone would
  pick the unavailable French and then fall back to English.
- `FirstVisitLanguage` takes an optional `storage` prop (default:
  `localStorage`) for testability.
- The runtime check reads the top letter row from the on-screen keyboard's SVG
  texts, filtering single capital letters, because the German layout also
  renders AltGr labels between the letters.
