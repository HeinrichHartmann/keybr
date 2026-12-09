# static-app-shell Specification

## Purpose

Defines the reduced, server-less application shell of the static build: which
pages it offers, how user data is kept locally, and how it meets the license
obligations of a modified keybr.com.

## Requirements

### Requirement: Offered pages
The static app SHALL offer the practice page, the typing test page, the
user's own profile/statistics page, the help page and the keyboard layouts
page, reachable from its navigation menu.

#### Scenario: Navigation lists the offered pages
- **WHEN** the static app is opened
- **THEN** its navigation offers practice, typing test, profile, help and layouts

#### Scenario: Practice is the start page
- **WHEN** the static app is opened without a page fragment
- **THEN** the practice page is shown

### Requirement: Server features are excluded
The static app SHALL NOT offer login, sign-up, the account page, public
profiles or profile sharing, high scores, multiplayer, premium/payment
offers, ads, or analytics.

#### Scenario: No account or login entry
- **WHEN** the user looks at the navigation menu
- **THEN** there is no sign-in, account, high-scores or multiplayer entry

#### Scenario: Excluded page fragment
- **WHEN** the user opens a fragment of an excluded page, such as `#/account` or `#/multiplayer`
- **THEN** the practice page is shown instead

#### Scenario: No ads or tracking
- **WHEN** any page of the static app is shown
- **THEN** no ad banners are displayed and no ad or analytics scripts are loaded

### Requirement: Anonymous local user
The static app SHALL always run as an anonymous user with no account. Settings
SHALL persist in the browser's local storage and lesson results in the
browser's local database, so they survive reloads and browser restarts on the
same browser and site.

#### Scenario: Settings persist across reloads
- **WHEN** the user changes a setting and reloads the page
- **THEN** the changed setting is still in effect

#### Scenario: Progress persists across reloads
- **WHEN** the user completes lessons and reopens the app later in the same browser
- **THEN** the profile page shows the previous results

### Requirement: Switchable UI language
The static app SHALL let the user switch the UI language from within the app
among all UI languages included in the build. The choice SHALL be remembered
in the browser and SHALL NOT be encoded in the URL. The UI language does not
change the typing language or keyboard layout, which remain separate user
settings as in upstream.

#### Scenario: First visit uses the browser language
- **WHEN** the static app is opened for the first time in a browser whose preferred language is German
- **THEN** the user interface is shown in German

#### Scenario: Unsupported browser language
- **WHEN** the browser's preferred languages are all unsupported UI languages
- **THEN** the user interface is shown in English

#### Scenario: Switching the UI language
- **WHEN** the user selects English in the app's language selector
- **THEN** the user interface switches to English without a page reload
- **AND** the URL does not change apart from its page fragment

#### Scenario: Choice is remembered
- **WHEN** the user has selected German and later reopens the app in the same browser
- **THEN** the user interface is shown in German

#### Scenario: All included languages are offered
- **WHEN** the user opens the language selector
- **THEN** every UI language included in the build is offered, each with its name

#### Scenario: Selector hidden with a single language
- **WHEN** the build includes only one UI language
- **THEN** no language selector is shown

#### Scenario: UI language does not change typing material
- **WHEN** the user switches the UI language from English to German
- **THEN** the typing language, keyboard layout and lesson text stay as they were

### Requirement: Shell texts follow the UI language
Texts added by the static app shell (such as the source link, the
modification notice and the language selector label) SHALL be shown in the
current UI language when a translation exists, and in English otherwise.

#### Scenario: German shell texts
- **WHEN** the UI language is German
- **THEN** the shell's own texts, such as the source code link, are shown in German

#### Scenario: Language without shell translation
- **WHEN** the UI language is one for which the shell has no translation
- **THEN** the shell's own texts are shown in English while upstream texts use that language

### Requirement: Source code and modification notice
The static app SHALL show, reachable from every page, a link to the public
source code of the exact version it was built from, and a notice that it is
a modified version of keybr.com, licensed under AGPL-3.0.

#### Scenario: Source link is available
- **WHEN** the user opens the navigation menu on any page
- **THEN** a link to the fork's public source code at the commit the build was made from is shown
- **AND** a notice states the app is a modified version of keybr.com under AGPL-3.0

### Requirement: Theme preference persists
The static app SHALL apply the user's chosen color theme and font on load,
without requiring a server to render them into the page.

#### Scenario: Theme survives reload
- **WHEN** the user switches to a dark theme and reloads the page
- **THEN** the page is shown with the dark theme

### Requirement: Typing fonts from Google Fonts only with consent
The static app SHALL offer a curated list of Google Fonts for the typing
text, next to the built-in fonts, grouped by style. The app SHALL NOT make any
request to a Google domain, and SHALL NOT offer or apply a Google font, until
the user has agreed once, because loading Google Fonts sends the visitor's IP
address to Google. The built-in fonts are bundled and need no consent. The
agreement and the chosen font are kept only in the browser and can be
withdrawn in the same menu.

#### Scenario: No consent, no request
- **WHEN** the user opens the app and the font menu without having agreed
- **THEN** only built-in fonts are listed, together with a notice that Google Fonts send the IP address to Google
- **AND** the browser makes no request to another origin

#### Scenario: Agreeing offers the Google fonts
- **WHEN** the user agrees to load more fonts
- **THEN** the Google fonts are listed in their own typeface, in the same groups as the built-in fonts
- **AND** choosing one shows the typing text in that font, also after a reload

#### Scenario: Withdrawing
- **WHEN** the user withdraws the agreement
- **THEN** the chosen Google font and the agreement are forgotten and nothing is requested from Google on the next load

#### Scenario: Non-Latin typing language
- **WHEN** the typing language does not use the Latin script
- **THEN** no Google font is offered or applied
