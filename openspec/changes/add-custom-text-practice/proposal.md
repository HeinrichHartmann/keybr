## Why

Someone who already has a passage on the clipboard should be able to paste
it and start typing without configuring a lesson or adding a book.

## What Changes

- Add **Custom Text** as a top-level sidebar destination with an empty paste
  area and a separate list of previously pasted texts.
- Turn a plain-text paste into ordered, keyboard-compatible passages. Detect
  chapters before collapsing whitespace and honor the custom-text settings.
- Remember past texts in this browser only. Do not mix them into Books.

## Capabilities

- New: `custom-text-practice`.

## Impact and exclusions

The change targets the fork's static app shell. No upstream files are
expected to change. Reuse the typing components and existing settings;
do not change the Settings-based custom lesson, book catalog, or book
bookmarks. File import, URL fetching, rich-text rendering, and cloud sync
are out of scope.
