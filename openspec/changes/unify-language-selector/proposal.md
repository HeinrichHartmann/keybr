# Proposal

## Why

The static app's language selector changes only the interface texts. To
practice German, a child must also find the typing language and the keyboard
layout in the settings dialog, which is too hard. We want a quick switch that
changes everything a language means for practice at once, while the settings
dialog stays the place for fine-grained choices. It also currently lists
about 40 UI languages, most of which have no sensible typing setup; we only
need English and German.

## What Changes

- The navigation's language selector becomes a **quick switch** between a
  short, curated list of complete **language setups**. Each setup names a UI
  language, a typing language and a keyboard layout. Initially:
  - English: English UI, English words, US layout.
  - German: German UI, German words, German (QWERTZ) layout.
- Selecting a setup sets, in one step: the UI language, the typing language
  of practice lessons, the keyboard layout (with its default geometry), the
  typing test's word language, and the book used by book lessons and the
  typing test if the setup names one (German: German "Alice in Wonderland";
  English: English "Alice in Wonderland").
- Adding another language later means adding one entry to the setup list; a
  setup is only valid if its UI language, typing language and layout all
  exist in the build (checked by a test).
- On a first visit (no setup chosen yet), the setup matching the browser
  language is applied, so a German browser starts with German lessons and the
  QWERTZ layout; any other browser gets English.
- The settings dialog is unchanged: it still allows fine-grained choices of
  typing language, layout, geometry and books, independent of the selector.
  The selector shows the chosen setup; it does not follow later changes made
  in the settings dialog.
- **BREAKING (static app only):** all other UI languages are no longer
  offered. A stored choice of one of them falls back to the browser language
  or English.

### Out of scope

- Changing upstream's settings dialog, or linking it back to the selector.
- More languages than English and German (possible later by adding a setup).
- Changing the lesson type (guided, word list, books, custom text).
- A "forget me" action, branding.

### Upstream files touched

None. The setup list, selector and settings update live in
`packages/static-site/`. Upstream logic is reused through public package
APIs (`@keybr/keyboard` languages, layouts and keyboard options, `@keybr/intl`,
`@keybr/settings`, `@keybr/lesson` setting properties, `@keybr/content`
books). `docs/fork.md` is updated.

### Prerequisite

The change `add-static-site-build` must be archived first, so that its
`static-app-shell` spec exists as a main spec that this change modifies.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `static-app-shell`: the language selector becomes a quick switch between
  curated language setups (UI language, typing language, layout, books);
  only English and German are offered.

## Impact

- `packages/static-site/lib/`: setup list, selector, first-visit sync, and
  their tests.
- `packages/static-site/scripts/check-runtime.js`: the language switch step
  also verifies the typing settings and layout.
- Existing users of the deployed site: a first visit after the update applies
  the browser's setup once if they had never used the selector.
- New dependencies of `@keybr/static-site` on `@keybr/keyboard`,
  `@keybr/settings`, `@keybr/lesson`, `@keybr/content` (all in-repo).
