# Fork notes

This repository is a family-friendly, special-purpose fork of
[keybr.com](https://github.com/aradzie/keybr.com), deployed as plain static
files. This document lists everything that differs from upstream, so that
merging upstream stays cheap. The principle: add new files, do not edit
upstream files.

## Fork-specific files

- `packages/static-site/` is a new workspace package (`@keybr/static-site`):
  the static entry point, app shell, string table, webpack config, HTML
  generator, source-state warning, and the static and runtime checks. See
  `packages/static-site/README.md`.
- `.github/workflows/pages.yml` builds the static site and deploys it to
  GitHub Pages (https://heinrichhartmann.github.io/keybr/) on every push
  to `main`. Upstream's `ci.yml` is untouched and also runs on the fork.
- `packages/page-practice/lib/practice/keyboard-visibility.tsx` (and its
  `.module.less`): the hover "×" that hides the practice keyboard and the
  "Show the keyboard" checkbox in the keyboard settings. Hiding switches to
  upstream's compact layout (`prefs.practice.view`); its English and German
  texts live in that file, not in the translation files.
- `packages/static-site/lib/TextPractice.tsx`, `ScratchPage.tsx`,
  `CustomShelf.tsx`, `custom-library.ts`, `text-import.ts`, `custom-text.ts`,
  `custom-text-history.ts` and `pages/custom-text.tsx` (with tests): own
  texts. Pasting anywhere outside a text field opens the scratch pad
  (`#/scratch`, text in `sessionStorage` `static-site.scratch`), which types
  the text one paragraph at a time: Markdown headings and two or more blank
  lines start chapters, and paragraphs longer than about ten lines of 80
  characters are split at sentence ends. "Save to library" names it and puts
  it on the Custom shelf at the bottom of the library root, which also
  imports `.md`/`.txt` files and links (raw files, gists, GitHub files and
  folders, GitHub Pages; other sites usually refuse cross-site reads, then
  the file has to be downloaded first). Imported links can be updated.
  Custom texts live in IndexedDB (`static-site-custom`, per profile) and open
  at `#/custom/<id>` with their position in `static-site.custom.position.<id>`.
  Each passage runs in the normal trainer as a scoped custom lesson; the
  overridden settings are never persisted. The former Custom Text page and
  its rail entry are gone; its "Past texts"
  (`static-site.customText.history`) move to the Custom shelf once.
- `packages/static-site/lib/profiles.ts`, `profile-boot.ts`,
  `ProfilesPage.tsx` and `ProfilesPage.module.less` (with tests): local
  profiles, so several people can share one browser without an account
  (issue #7). `entry.ts` imports `profile-boot.ts` first; it replaces
  `window.localStorage`, `sessionStorage` and `indexedDB` by views of the
  active profile before any other code runs, so upstream code is unchanged.
  The default profile uses the keys and databases as they are (existing data
  becomes the default profile without a migration); another profile prefixes
  its keys with `profile:<id>:`, suffixes its databases with `@<id>` and has
  its own theme cookie `prefs-<id>`. The profile list lives in the raw
  `localStorage` key `static-site.profiles`. Two modes: with one untouched profile
  (the default) nothing about profiles shows outside the Profile page; with
  more, `ProfileMenu.tsx` shows the person's emoji avatar at the top right
  of the window, fixed in the corner like a Google account avatar, and a
  click lists the others to switch to (a switch reloads the app). The top
  of the Profile page (`ScreenPrefaceContext`) lists all profiles: click
  the name to rename, the avatar to pick another; `#/profiles` redirects
  there. `page-profile/lib/ProfilePage.tsx` moves the download and reset
  buttons from the bottom to the top. `set-profile` and `set-language` are commands too.
  There is no full-screen button: that is a browser setting.
- `packages/static-site/lib/FontMenu.tsx`, `FontMenu.module.less` and
  `fonts.ts` (with tests): the typing text font menu. It lists the built-in
  fonts and curated Google Fonts in one grouped list. Google fonts
  are requested only after the user agreed once (the request sends the IP
  address to Google); the consent and the chosen font live in `localStorage`
  (`static-site.remoteFonts.*`), not in the settings. The chosen Google font
  is applied to the typing text by a `<style>` rule that overrides the font
  of upstream's `TextLines` root class, so no upstream file changes. The
  built-in font of the typing text stays second in that rule's font list: the
  typing text draws spaces and line breaks as private use characters
  (U+E000..U+E003) that only the built-in fonts have glyphs for. It
  applies only while the typing font setting is still the one it was chosen
  on, and only for Latin typing languages. To offer another font, add it to
  `remoteFonts` in `fonts.ts` (the family name must exist on Google Fonts).
- `library/`: the text library at the repository root (see `library/README.md`
  for the list of texts). `library/sources/` (git-ignored, filled by `make
  fetch`, pinned by `library/sources.lock`) holds the original downloads;
  `library/scripts/` the converters that produce the texts; the `Makefile`
  has `fetch`, `texts`, `check` and `readme` targets.
- Translations: texts with the same `work` front matter value (for example
  `bible/john`, `bible/psalms`, `alice-wonderland`) are the same work in
  several languages. Switching the language while reading one opens the
  translation at the same chapter and verse (or the same relative position in
  the chapter for texts without verse numbers):
  `packages/static-site/lib/translation.ts`, used by `applySetup`. Upstream
  edit: `LibraryEntry.work` in `packages/keybr-content/lib/books/library.ts`.
- `library/texts/`: the flat source of the library texts, one
  Markdown file per text with YAML front matter (`id`, `title`, `language`,
  `author`, optional `edition`, `collection`, `source`). The `collection` field
  is a logical path such as `songs/christmas`; the file layout does not
  define collections. See `packages/static-site/README.md`.
  `scripts/build-books.js` generates the content and catalog from it, and
  `packages/static-site/scripts/build-book-covers.js` (with a test) renders the cover images
  `packages/keybr-content/assets/cover-image-de-*.jpg`, which are original
  illustrations. The generated files are committed. The former books
  "Weihnachtslieder" and "Gedichte" by Goethe (public-domain German texts, in
  modern spelling) are now the collections `songs/christmas` and
  `poetry`. Their legacy IDs still resolve. The legacy text directories
  `packages/static-site/songbook/` and `goethe/` are superseded by `library/texts/`;
  their sources are recorded in the `source` fields.
- `docs/fork.md` is this file.
- `openspec/` holds the OpenSpec specs and change proposals of the fork.
- `packages/keybr-commands/` (`@keybr/commands`, depends on `downshift`): the
  command layer. Every user action is a named command, registered by the
  component that owns it with `useCommands` together with its key bindings;
  toolbar buttons and keys only run commands by name. The rule: a key with
  Ctrl is a command, every other key is typing input and goes to the typing
  area wherever the focus is (`isStrayTypingKey`); only Esc closes overlays.
  After a command the focus returns to the text (`focusTyping`). Ctrl+P opens
  the command line (`CommandLine.tsx`, Tab completes, `name value` passes an
  argument). Ctrl+J opens the leader menu (`LeaderMenu.tsx`): letters walk a
  tree (`r v` random passage, `s h w` hard mode retry word); a centered menu
  shows the next layer after a short pause. Modes are offered as `set-<mode>
  <value>`; the toggle and cycle commands are hidden and only serve the
  toolbar buttons. The `?` cheat sheet is generated from the key bindings.
  `packages/static-site/lib/random-passage.ts` (random passage, chapter or
  text) backs the `random-*` commands.

## Touched upstream files

- `package-lock.json` is regenerated because a workspace package was added.
  On a merge conflict, take upstream's version and run `npm install` again.
- Command layer: `page-practice/lib/practice/Controller.tsx` (Esc no longer
  restarts the lesson), `Controls.tsx`, `PracticePassage.tsx` and `frame.ts`
  (commands, `navigation` slot for the chapter picker),
  `keybr-textinput-ui/lib/TextArea.tsx` (the Enter hotkey is gone, the typing
  rule covers it), `page-typing-test/lib/components/TestScreen.tsx` and
  `ReportScreen.tsx` (typing rule, `next-test` on Ctrl+Enter), and the
  `package.json` files that depend on `@keybr/commands`.

- `packages/page-practice/lib/practice/Presenter.tsx`: the `View` enum and
  the `prefs.practice.view` preference moved to `keyboard-visibility.tsx`
  (imported back), plus a `handleHideKeyboard` handler and the hide button
  in the keyboard container. The three views share one `PracticeLayout` in a
  `ScreenFrame` (see "Screen frames" below): the practice controls are the
  toolbar, the passage is the content, the keyboard follows it in the normal
  view, and the indicators are the bottom bar (not in the bare view). A view
  switch only adds or removes the keyboard and the indicators, so the text
  input is never remounted (tested in `PracticeScreen.test.tsx`). On a merge
  conflict, keep upstream's version and re-apply the visibility controls and
  this single layout. Text and keyboard
  have no `Zoomer` wrapper. Its remaining styles live in `Studio.module.less`.
  The static shell supplies the dark palette in
  `packages/static-site/lib/entry.less`.
  The keyboard-hidden compact view is the default; saved view choices are
  respected. The tour is opened through Help and restores the chosen view
  when closed. `Controls.tsx` uses a keyboard icon for the layout switch.
- `packages/page-practice/lib/settings/KeyboardSettings.tsx`: one import and
  `<ShowKeyboardProp />` after `<LayoutProp />`.
- `packages/page-practice/lib/practice/PracticeScreen.tsx` restores the book's
  word offset before generating a lesson and saves it on completion through
  the optional `BookmarksContext` exported by `lib/index.ts`. The static
  shell provides browser storage; other hosts do not use bookmarks.
- `packages/page-practice/lib/practice/PracticeScreen.tsx` also calls the
  optional `LessonCompletedContext` (new file `practice/completed.ts`,
  exported by `lib/index.ts`) when a lesson is finished, before the result is
  validated, so a too short passage still counts as completed. Custom texts
  use it to move on to the next passage. `LessonSkippedContext` (same file),
  called from `Controller.tsx`, does the same for the forward button and
  Ctrl+Right.

`packages/static-site/lib/entry.less` imports upstream's
`packages/keybr-pages-server/lib/Shell.module.less` (page body theme colors)
instead of copying it, so a change there applies to the static app too.

- Screen frames (see `docs/screen-architecture.md`): new
  `packages/keybr-pages-shared/lib/ScreenFrame.tsx` (with
  `ScreenFrame.module.less`, one export in `lib/index.ts`) lays out a
  screen's title, optional title context, optional toolbar, content and
  optional bottom bar. The static app mounts `lib/AppShell.tsx` (navigation,
  main landmark, portal and toast hosts) once around its routes. Edited to
  compose a `ScreenFrame` instead of upstream's `Screen` and in-page toolbars:
  `page-practice/lib/settings/SettingsScreen.tsx` (Reset and Done in the
  toolbar, section headings at level 2, its `.module.less` removed),
  `page-typing-test/lib/components/TestScreen.tsx`, `ReportScreen.tsx` and
  `SettingsScreen.tsx` (new `title.tsx`; duration and settings, Next test and
  Done in the toolbar; `Toolbar.tsx` without centering fillers; the test text
  no longer has a 60rem minimum width), and `page-profile/lib/ProfilePage.tsx`.
  Settings explanations in `page-practice/lib/settings` and
  `keybr-textinput-ui/lib/TypingSettings.tsx` use the shared widget `SettingHint`
  beside the relevant control or group instead of the page-wide explanation
  switch. Profile retains its independent explanation switch.
  Help and Layouts are framed by the static page modules. `HelpPage.tsx` and
  `LayoutsPage.tsx` omit their localized article title when framed and keep it
  when rendered standalone. In practice, `Controller.tsx` clears held keys and
  cancels the idle timer on input blur; `Presenter.tsx` preserves the passage
  when focus moves to a control or the learner switches views.
  The host of the practice page supplies the title, title context,
  extra toolbar elements and status through `PracticeFrameContext` (new
  `page-practice/lib/practice/frame.ts`, exported by `lib/index.ts`): Books
  show the book title with its library location, the chapter jump and "Choose
  another text"; custom texts show the text with its actions and passage
  status. Without a provider the title is "Practice". The upstream app uses
  the same frames; upstream's `Screen` is no longer used by these pages. On a
  merge conflict, keep upstream's version and re-apply the frame composition.

- Words per lesson: `packages/keybr-lesson/lib/words-per-lesson.ts` (new,
  setting `lesson.wordsPerLesson`, default 20, 5–50 in steps of 5) and
  `lib/text/fragment-words.test.ts` (new). Edited: `lib/index.ts` (one export),
  `lib/text/fragment.ts` (the lesson length counts words instead of upstream's
  `lesson.length` characters), the expected texts in `lib/customtext.test.ts`,
  `lib/guided.test.ts` and `lib/wordlist.test.ts` (now 20 words), and
  `packages/page-practice/lib/settings/lesson/LessonLengthProp.tsx` ("Words
  per lesson" slider with the number shown; English and German texts in the
  file). The practice toolbar's `WordCountDial.tsx` adjusts the same setting.
  Custom texts show the configured size even when the last passage is shorter.
  Upstream's `lesson.length` setting is no longer used.

- `packages/keybr-content/lib/books/book.ts` and
  `packages/keybr-content-books/lib/load.ts`: metadata, covers and dynamic
  loaders now come from the generated library catalog. Existing `Book`
  constants remain compatible; new texts are added to `Book.ALL` automatically.
  The old Goethe and Christmas anthology IDs load their standalone members
  in the original order. On a merge, add any new upstream texts to `texts/`
  and regenerate the catalog and loaders.
- `packages/keybr-lesson/lib/settings.ts`: the book paragraph index no longer
  has a fixed 1,000-paragraph ceiling, allowing the library's chapter action
  to reach the final chapters of long books. `BooksLesson` bounds the index
  against the actual content length.
- `eslint.config.js`: one block appended at the end that turns off five
  React Compiler rules of `eslint-plugin-react-hooks` 7.x
  (`immutability`, `preserve-manual-memoization`, `refs`,
  `set-state-in-effect`, `set-state-in-render`). Upstream code does not
  satisfy them yet (see upstream's `react-compiler` branch), which made the
  `lint` step of `ci.yml` fail on every run since the fork was created. On a
  merge conflict, keep upstream's version and re-append the block if lint
  still fails; delete it once upstream's code passes the rules.

- "Music" sound theme: new `packages/keybr-textinput-sounds/lib/synth.ts`
  (Web Audio synthesizer, an orchestra by sound group: vowels brass,
  fricatives strings, nasals clarinet, liquids flute, stops marimba, space
  snare, all on one pentatonic scale) and `synth.test.ts`. Edited:
  `lib/settings.ts` (one theme entry), `lib/player.ts` (the sound player takes
  the typed character; the music theme plays its note instead of the click,
  errors still play the blip), `package.json` (a `test` script), and one
  argument at each call site, `page-practice/lib/practice/Controller.tsx` and
  `page-typing-test/lib/components/TestScreen.tsx`. Off by default: choose it
  in the typing settings (Play sounds on, Sound theme "Music"). A wrong key
  plays the error blip, not a note.

- Added books: `packages/keybr-content-books/lib/data/en-dhammapada.json` and
  `packages/keybr-content/assets/cover-image-en-dhammapada.jpg` (new, an
  original cover), plus a catalogue entry in
  `packages/keybr-content/lib/books/book.ts` and a loader case in
  `packages/keybr-content-books/lib/load.ts` (a few lines each; keep upstream's
  version on a merge conflict and re-add the entries). The Dhammapada
  (F. Max Müller's translation, Sacred Books of the East, public domain) comes
  from Project Gutenberg ebook #2017 through
  `packages/static-site/scripts/book-dhammapada.mjs`, which imports the
  numbered verses into the library's Markdown source. Books appear in the
  sidebar's Library, filtered by language.
  Eight more public-domain English books were added the same way (one
  original cover each, `cover-image-en-<id>.jpg`, drawn as SVG; one
  `Book.EN_*` entry, one `Book.ALL` item, one cover import and one loader
  `case` each in the same two files, so those have more entries now; on a merge conflict keep all entries). Their data files come
  from Project Gutenberg through the single script
  `packages/static-site/scripts/books-gutenberg.mjs` (usage and cleaning rules
  in its header comment; it fails if a chapter count or size changes):
  The Wonderful Wizard of Oz (#55, L. Frank Baum), Peter Pan (#16, J. M.
  Barrie), The Wind in the Willows (#289, Kenneth Grahame), Through the
  Looking-Glass (#12, Lewis Carroll), Treasure Island (#120, R. L. Stevenson),
  The Gospel of Buddha (#35895, Paul Carus), Tao Te Ching (#216, translated
  by James Legge) and Meditations (#2680, Marcus Aurelius; the translation of
  that ebook is Meric Casaubon's of 1634, not George Long's). The ids are
  `en-wizard-of-oz`, `en-peter-pan`, `en-wind-in-the-willows`,
  `en-looking-glass`, `en-treasure-island`, `en-gospel-of-buddha`,
  `en-tao-te-ching` and `en-meditations`.
  The four gospels (Matthew, Mark, Luke, John) are in English (World English
  Bible), German (Luther Bible 1912) and Latin (Clementine Vulgate 1598), all
  public domain, converted from the eBible.org USFM files by
  `library/scripts/books-gospels.mjs` (ids `en-matthew` ... `de-john`,
  `la-vulgate-matthaeus` ...). Every verse is one paragraph with its verse
  reference (`numberedVerses`): only the English source has paragraph markers,
  so the verse is the unit in all three. Footnotes, Strong's numbers and the
  Glossa commentary are dropped; Latin is ASCII with `ae`/`oe` and `i` for
  `j`. Their covers come from `library/scripts/cover-gospels.mjs` (original
  drawings, macOS: needs Chrome and `sips`).

  More Latin texts (Cicero De senectute and De amicitia, Seneca De brevitate
  vitae and Epistulae morales I-IV, Sallust Bellum Catilinae, Caesar De bello
  civili, Tacitus Germania, Vergil Aeneis, Horace Carmina, selections from Newton's Principia) come from The Latin Library
  through `library/scripts/books-latin-library.mjs` (Markdown sources `library/texts/la-*.md`;
  numbers, notes and footers removed, ASCII only; the Latin Library spells
  some texts with u for v). Covers: `library/scripts/cover-latin.mjs`. The Latin word
  list and phonetic model are still built only from Caesar and Ovid.

No other upstream file is edited. In particular `webpack.config.js`,
`.gitignore` (the `build/` directories are already ignored) and the
translation files are untouched.

## Copied upstream components

These files in `packages/static-site/lib/upstream/` are copies of files from
`packages/keybr-pages-browser/lib/`, because that package is an app package
with no public exports. Each copy has a header naming its source and the
upstream commit it was copied from.

| Copy                                 | Source                                                          |
| ------------------------------------ | --------------------------------------------------------------- |
| `lib/upstream/IntlLoader.tsx`        | `packages/keybr-pages-browser/lib/loader/IntlLoader.tsx`        |
| `lib/upstream/ThemeProvider.tsx`     | `packages/keybr-pages-browser/lib/themes/ThemeProvider.tsx`     |
| `lib/upstream/LazyThemeDesigner.tsx` | `packages/keybr-pages-browser/lib/themes/LazyThemeDesigner.tsx` |
| `lib/upstream/NavMenu.module.less`   | `packages/keybr-pages-browser/lib/NavMenu.module.less`          |

Settings and theme integration points:

- The sidebar links to `PreferencesPage.tsx` for lesson generation, typing-test
  content, and input rules. The Appearance tool in `ScreenFrame` switches the
  shell's docked sidebar to section navigation and fills the main panel. The
  underlying screen stays mounted until the user returns. Presets own the palette,
  passage typeface, caret, whitespace, keyboard highlights and sound profile.
  `AppearanceWorkspace.tsx` owns the editable Custom copy and preserves it when
  switching presets. Font size, playback mode, volume, remote-font consent and
  lesson length are independent of the theme.
- `page-practice/lib/practice/Controls.tsx` groups view, font, size, sound,
  settings, tour, restart and skip in the practice frame's toolbar.
  `PracticeScreen.tsx` separates appearance and playback options from the lesson
  loader's settings; `Controller.tsx` supplies live rendering and audio options
  rather than capturing them in `state/lesson-state.ts`.
- `ThemeProvider.tsx` (with `lib/theme.ts`): the interface font is always the
  default (Open Sans); a stored interface font is ignored.

After every upstream merge, review upstream changes to the sources, for
example:

```shell
git diff <previous-upstream-commit> upstream/HEAD -- \
  packages/keybr-pages-browser/lib/loader/IntlLoader.tsx \
  packages/keybr-pages-browser/lib/themes \
  packages/keybr-pages-browser/lib/NavMenu.module.less
```

and port relevant changes into the copies. Upstream refactors of the page
packages surface as compile errors in `@keybr/static-site`, not as merge
conflicts.

## Language setups

The language selector of the static app is a quick switch between curated
language setups (UI language, typing language, keyboard layout, book), defined
in `packages/static-site/lib/language-setups.ts`; currently English (US layout)
and German (QWERTZ). Adding a language means adding one entry there. A test
checks that each setup is consistent. Upstream is reused only through public
package APIs, so no upstream file is touched.

Coupling to re-check after upstream merges: `@keybr/page-typing-test` does not
export `typingTestProps`, so `language-setups.ts` defines fork-local props with
the same keys (`typingTest.textSource.language`, `typingTest.book`,
`typingTest.book.paragraphIndex`). A unit test reads
`packages/page-typing-test/lib/settings.ts` and fails if these keys are renamed.

## Storage caveat

Upstream stores anonymous settings under the generic localStorage key
`settings` and results in a fixed IndexedDB database. Two builds, or this app
and another site, on the same origin share this data. This is acceptable for a
family deployment on an otherwise static site. The language choice is
stored under `static-site.locale`; the setup's typing settings are stored in the
regular `settings` entry. Library selections and saved positions use
`static-site.library.*` keys (positions are keyed by text ID and paragraph), so
the names must stay stable for resume and bookmarks to keep working.
All of this is per local profile (see `profiles.ts`): the keys above are those
of the default profile, other profiles store the same keys with a prefix.

## Deployment policy before branding

Until the branding follow-up removes the keybr name and logos, a deployment is
for private family use only: unlisted URL, not linked or promoted. The built
`index.html` carries `noindex` and a neutral title. The app shows a link to the
source of the exact commit it was built from and a notice that it is a
modified version of keybr.com under AGPL-3.0. Push the commit before
deploying, the build warns if it was not pushed.

## Merging upstream

`origin` is this fork. Add the original repository once with
`git remote add upstream https://github.com/aradzie/keybr.com.git`.

```shell
git switch main
git fetch upstream
git remote set-head upstream --auto
git merge upstream/HEAD
npm install            # regenerates package-lock.json if it conflicted
npm run compile
npm test
npm run build-static -w @keybr/static-site
npm run check-static -w @keybr/static-site
npm run check-runtime -w @keybr/static-site
```

Then review the copied components as described above.

## Deployment to keybr.heinrichhartmann.com

`.github/workflows/deploy.yml` builds the static site and uploads it to the
private S3 bucket `keybr.heinrichhartmann.com` (CloudFront in front, HTTPS,
`X-Robots-Tag: noindex`). It runs on every push to `main` and on manual
dispatch (`gh workflow run deploy`). AWS access is by GitHub OIDC with no
stored keys: the deploy role trusts only this repository's `main` branch. The
infrastructure is owned by Cloud Admin (Crew), not by this repository. The
repository variables `AWS_DEPLOY_ROLE_ARN` (role ARN, not a secret) and
`CLOUDFRONT_DISTRIBUTION_ID` configure it. `main` is the default branch; the
GitHub Pages workflow also runs on `main`.
