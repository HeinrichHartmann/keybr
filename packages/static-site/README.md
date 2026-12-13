# @keybr/static-site

A server-less, location-independent static build of the app: an `index.html`
plus an `assets/` directory, with hash routing (`index.html#/help`), an
anonymous local user (settings in localStorage, results in IndexedDB), and a
reduced menu (practice, profile, typing test, help, layouts, theme switcher and a
language quick switch). No upstream file is edited, see `docs/fork.md`.

## Practice design

Touch typing can be a mindfulness exercise. Keep the reading surface quiet:
the passage and caret are the focus. Put the collection, book, chapter and
verse reference in the header, not among the words being typed. Leave space
around the text and keep its position steady as one verse gives way to the next.
Auto fits verse within a 3rem ceiling and flowing prose within 2rem. When space permits, the verse area can
extend up to a quarter of the reading column's width on each side.
For verse, it fits the whole work at one size and centers each stanza as a
block, keeping its lines aligned. An explicit size is respected unless the
current verse needs to shrink to fit. Practice metrics are off by default.

The comma and lowercase toolbar buttons change what you need to type, not
what you see. Both start enabled in a new browser session. Changes stay in
the current tab through navigation and reloads. **Skip punctuation** moves the caret past punctuation and
parenthetical notes. Type `Mara will` for `Mara (the tempter) will`.
Standalone punctuation can still be typed. If the entire passage is a note,
Space or Enter continues. **Accept lowercase for capital letters** lets
you type `B` or `b` for a printed `B`. Both work across practice modes.

## Language setups

The sidebar opens guided lessons, common words, or the Library (see below).
The browser remembers the selection for each language and the next lesson for
each text. An unfinished lesson is offered again on return.

The language selector in the navigation switches a whole setup at once: UI
language, typing language, keyboard layout and book (also for the typing
test). The setups (English, German, Latin) are listed in `lib/language-setups.ts`;
add an entry there to offer another language. On a first visit the setup
matching the browser language is applied. The settings dialog stays available
for fine-grained changes and is independent of the selector.

## Library

Copy the address bar during library practice, or choose **Share** beside the
title. Both show the current passage and preset theme. Moving to another
passage updates the address without adding a Back-button step. Custom theme settings
stay on your device. You can also append a fragment to the site's address:

| Destination | Fragment |
| --- | --- |
| German lessons | `#/de` |
| O du fröhliche, second stanza, Modern Classic Dark | `#/de?book=de-song-o-du-froehliche&verse=2&theme=modern-classic` |
| Psalm 23 in German | `#/de?book=de-psalms&chapter=psalm-23` |
| Shakespeare's Sonnet 18 | `#/en?book=en-shakespeare-sonnet-18` |

`chapter` is the catalog chapter ID. `verse` is the printed verse number,
or the one-based stanza or paragraph within that chapter. Omit either to
start at the first chapter or its first passage. Opening a passage link
starts there even if the recipient previously bookmarked a different verse.
The first-visit guide leaves the selected passage in place; reopen it from `?`.

The Library (German: Bibliothek) is the sidebar entry for texts, organized in
collections. `docs/fork.md` tracks the fork's implementation.

- The overview lists the texts of the current typing language, with direct
  previews of the texts in each collection.
- Collections are nested and virtual. They come from the `collection` field of
  each text, not from the file layout. Move through them with the breadcrumbs;
  every level has its own route, `#/books/pick/<path>`, for example
  `#/books/pick/songs/christmas`.
- A search field finds texts of the current language by title, author, edition
  or collection, across the whole library.
- Picking a text starts practice at once. A chapter selector jumps within texts
  that have chapters, starting the selected chapter from the beginning.
- Resume: the last text and position of each language are remembered, and an
  unfinished lesson is offered again.

Library books and pasted texts show one paragraph or stanza at a time, regardless
of the words-per-lesson setting. Separate passages with a blank line. In prose
and pasted text, an ordinary newline flows as a space; leave a space before a
newline to keep an explicit line break. Auto fits the current prose paragraph.
In `poetry` and its subcollections, write each verse line on its own line;
either Space or Enter continues to the next line. Set
`lineBreaks: preserve` in a text's front matter to keep each newline as a
visible line ending, or `lineBreaks: flow` to join lines even in a poem.

The Dhammapada stays in **Philosophy & wisdom**. Its `#` headings are chapters.
With `numberedVerses: true`, each blank-line-separated paragraph starts with
a source reference such as `1.` or `58-59.`. Practice shows the reference
beside the chapter title, but only the translated text is typed. Jointly
translated verses remain one exercise. The import preserves the line endings
of the Gutenberg plain-text edition within each verse.

Under **Bible / Old Testament**, each language has its complete Psalter: World
English Bible Classic, Lutherbibel 1912, or Vulgata Clementina (1598). Choose
a psalm in the chapter selector and type one verse at a time. Psalm and verse
numbers follow the chosen edition, so Latin references can differ.

Collections in use: `fiction`, `poetry`, `songs/christmas`,
`bible/new-testament` and `wisdom`. Existing text IDs (for example
`de-weihnachtslieder` or `en-matthew`) stay unchanged, so saved bookmarks keep
working. The legacy IDs of the song and Goethe anthologies still resolve.

## Fonts

The font button in the practice toolbar selects the font of the typing text.
The adjacent size selector overrides the current view's size; Auto restores it.
The speaker opens playback mode and keyboard sound theme settings. The font menu
lists the built-in fonts that support the typing language and, after the user
agreed once, a curated list of Google Fonts (`remoteFonts` in `lib/fonts.ts`),
grouped by style. Nothing is requested from Google before the agreement,
because loading Google Fonts sends the visitor's IP address to Google; the
agreement can be withdrawn in the same menu. `check-runtime` fails if the
app contacts another origin, which covers this. Google fonts are offered for
Latin typing languages only.

## Texts

The library texts are in `texts/`, a flat directory with one Markdown file per
text. The folder layout does not matter; the `collection` field places a text.
Each file starts with YAML front matter:

```yaml
---
id: de-example
title: Title of the text
language: de
author: Name of the author (years)
edition: optional, the edition or version used
collection: poetry
source: where the text was taken from
---
```

A text with chapters has one `#` heading per chapter. A standalone song or poem
has one `#` heading with its title, followed by its stanzas.

After editing a text run `npm run build-books -w @keybr/static-site`, which
generates the content and catalog, and commit the generated files.
`npm run check-books -w @keybr/static-site` verifies that they are up to date.

Only public-domain texts are bundled (authors who died more than 70 years ago).
The `source` field is the record of where each text comes from and why it may
be bundled; keep it accurate. A text that is still under copyright, for example
a song whose author died less than 70 years ago, must not be added without
permission of the rights holder. This repository and the deployed site are
public.

## Build

```shell
npm run build-static -w @keybr/static-site       # production, into packages/static-site/build/
npm run build-static-dev -w @keybr/static-site   # development build
```

The production build first runs `scripts/source-state.js`, which prints a
warning (and continues) when the working tree has uncommitted changes or the
current commit is not contained in any branch of the remote that points to the
fork repository. The app links to `<repository>/tree/<commit>`, so push the
commit before deploying. The repository URL defaults to
`https://github.com/HeinrichHartmann/keybr` and can be overridden with the
`STATIC_SITE_REPOSITORY_URL` environment variable.

## Checks

```shell
npm test -w @keybr/static-site                    # unit tests
npm run check-static -w @keybr/static-site        # reference scan of build/
npm run check-runtime -w @keybr/static-site       # headless Chrome run
npm run check-runtime-negative -w @keybr/static-site
```

- `check-static` fails, naming the file, on absolute site paths in HTML/CSS,
  `"/assets/..."` in scripts, or missing referenced files.
- `check-runtime` serves `build/` at `/a/b/typing/` on a local server with
  S3-like content types (`*.data` as `application/octet-stream`, the
  documented mapping), drives headless Chrome through practice typing, page
  navigation, a reload of `#/typing-test` and a language switch (UI, practice layout), and fails
  on failed requests, requests outside the sub-path, `/_/` requests,
  websockets, uncaught exceptions or wrongly typed model files. It needs a
  local Chrome: set `CHROME_PATH` if it is not at
  `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
- `check-runtime-negative` serves `*.data` as `binary/octet-stream`, the S3
  default, and passes only if the check fails with a content type problem.

## Deployment

Copy the contents of `build/` to the static web space. The language model
files (`*.data`) must be served as `application/octet-stream`, which S3 does
not do by default. Use two passes:

```shell
aws s3 sync packages/static-site/build s3://BUCKET/PATH/ \
  --exclude "*" --include "*.data" --content-type application/octet-stream
aws s3 sync packages/static-site/build s3://BUCKET/PATH/ --exclude "*.data"
```

On other hosts, copy the directory as is and make sure `*.data` files get the
content type `application/octet-stream` (for example with a MIME type mapping
for the `.data` extension). The directory can be placed at any URL location,
nothing needs rebuilding. No rewrite or fallback rules are needed.

Until the branding follow-up, deploy for private family use only: use an
unlisted URL and do not link or promote it. `index.html` asks search engines
not to index the page (`noindex`).
