## Workspace

| Region | Purpose and default contents |
| --- | --- |
| Left sidebar | A menu button opens a single navigation panel. Language and keyboard layout come first; then Guided lessons, Library, Common words, Custom Text and Typing Test. My progress, appearance preferences and Help are secondary destinations. Keep pasted history under Custom Text, not Library. |
| Title | One line naming the active material: `Guided lessons / E`, `Book title / Chapter 3`, or the selected custom text and section. Omit a missing qualifier rather than showing a placeholder. |
| Top toolbar | Formatting and current-passage commands, not navigation or statistics. See the default inventory below. |
| Center | The passage and caret are the visual anchor. The selected view determines whether the on-screen keyboard or other typing aids are present. |
| Bottom status strip | Focus key or chapter when applicable, last-exercise speed and accuracy when available, and daily goal. Detailed key metrics are a disclosure, not a permanent dashboard. |

## Proposed default toolbar, from left to right

| Control | Presentation and behavior |
| --- | --- |
| View | One selector for passage with keyboard, passage with metrics, or text only. |
| Font and size | Adjacent controls: a font picker and a compact size selector. Auto preserves the view's default; S, M, L and XL override it. Remember both locally. Reuse the consent-aware font picker. |
| Sound | One speaker button showing muted or enabled. Its menu contains playback mode (off, keys, errors, all) and sound theme. Disable theme selection when playback is off. |
| Lesson settings and Help | Separate gear and help buttons. The gear opens lesson options; Help opens the guided tour. Theme and other infrequent preferences stay out of the default toolbar. |
| Restart and Skip | A distinct pair at the far right. Restart repeats this passage from the beginning; Skip advances. Neither is browser Back. |

Use native controls for simple choices and shared widget buttons for anchored menus. Give icon actions a localized accessible name, a tooltip on hover or focus, and a visible focus indicator. Keep the primary actions together on narrow screens; move secondary choices into a disclosure before the toolbar overflows.

## Session and presentation

Use one passage area across views. Keep transient control visibility separate from the saved view, sidebar preference, and lesson state. An accepted typing input enters focus mode; modifier keys and menu shortcuts do not. Retain the typing target and its geometry when hiding surrounding UI. Honor reduced motion.

Pointer movement beyond incidental jitter, Escape, keyboard navigation to controls, or a tap outside the typing target reveals the controls. Do not steal focus on pointer movement. Keep controls visible during menu interaction; closing a menu with Escape returns focus to its trigger without triggering a lesson command. A pause is not a request to reveal controls. The next accepted passage input hides them again.
