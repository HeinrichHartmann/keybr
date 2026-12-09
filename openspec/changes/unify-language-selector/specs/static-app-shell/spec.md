# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Switchable UI language`
- TO: `### Requirement: Language quick switch`

## MODIFIED Requirements

### Requirement: Language quick switch
The static app SHALL offer one language selector in its navigation, on every
page, as a quick switch between a curated list of language setups. Each setup
defines a UI language, a typing language and a keyboard layout, and may name
a book. Selecting a setup SHALL set the UI language, the typing language of
practice lessons, the keyboard layout, the language of the typing test's
words, and, if the setup names a book, the book used by book lessons and by
the typing test. The offered setups SHALL be English (English UI, English
words, US layout) and German (German UI, German words, German QWERTZ
layout). The choice SHALL be remembered in the browser and SHALL NOT be
encoded in the URL. The settings dialog SHALL keep allowing independent,
fine-grained changes of typing language, layout and books; such changes do
not change the UI language.

#### Scenario: First visit uses the browser language
- **WHEN** the static app is opened for the first time in a browser whose preferred language is German
- **THEN** the user interface is shown in German
- **AND** practice lessons use German words with the German (QWERTZ) layout

#### Scenario: Unsupported browser language
- **WHEN** the browser's preferred languages match no offered setup
- **THEN** the English setup is used

#### Scenario: Switching the UI language
- **WHEN** the user selects German in the language selector while English is active
- **THEN** the user interface switches to German without a page reload
- **AND** the practice lesson switches to German words
- **AND** the keyboard layout switches to German (QWERTZ)
- **AND** the URL does not change apart from its page fragment

#### Scenario: Typing test follows the language
- **WHEN** the user has selected German and opens the typing test with common words
- **THEN** the typing test uses German words

#### Scenario: Books follow the language
- **WHEN** the user selects German
- **THEN** book lessons and the typing test book source use the German book

#### Scenario: Choice is remembered
- **WHEN** the user has selected German and later reopens the app in the same browser
- **THEN** the user interface is shown in German and lessons are in German

#### Scenario: All included languages are offered
- **WHEN** the user opens the language selector
- **THEN** exactly English and German are offered, each with its name

#### Scenario: Stored choice no longer offered
- **WHEN** the stored language choice is a language that is not offered
- **THEN** the app behaves as on a first visit

#### Scenario: Fine-grained settings stay independent
- **WHEN** the user, with German selected, changes the keyboard layout or the typing language in the settings dialog
- **THEN** that change is kept and the UI language stays German
- **AND** it is replaced only when the user next selects a language in the selector

#### Scenario: Selector hidden with a single language
- **WHEN** the build includes only one language setup
- **THEN** no language selector is shown

#### Scenario: UI language does not change typing material
- **WHEN** the user changes the typing language or the keyboard layout in the settings dialog
- **THEN** the UI language does not change

#### Scenario: Lesson type is kept
- **WHEN** the user switches the language
- **THEN** the lesson type (guided, word list, books or custom text) stays as it was
