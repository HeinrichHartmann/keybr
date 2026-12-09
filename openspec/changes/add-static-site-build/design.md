# Design

## Context

See proposal.md for motivation. Relevant current state (observed in code):

- The HTML page is rendered by the server (`keybr-pages-server/lib/Shell.tsx`),
  which embeds a `__PAGE_DATA__` object (locale, user, public user, settings)
  and asset tags from a webpack manifest, and sets the theme as data attributes
  on `<html>`. Favicons are webpack assets from `keybr-pages-server/assets/`,
  referenced by absolute `/assets/…` paths in server-only code
  (`keybr-pages-server/lib/meta.tsx`).
- The browser app (`keybr-pages-browser/lib/App.tsx`) reads `__PAGE_DATA__`,
  loads translations, settings and theme, and routes with `BrowserRouter` over
  real URL paths (`/help`, `/typing-test`, locale prefixes like `/de/…`).
- `@keybr/pages-browser` is a leaf app package: it has no `main`/`types` entry
  and nothing imports it. All packages compile with `rootDir: "lib"` and
  import siblings through their compiled `.types` declarations, so importing
  upstream `.tsx` source files of another package from ours would fail to
  compile.
- Webpack's browser build (`webpack.config.js`, config named `browser`) uses
  `publicPath: "/assets/"` and runs `intlTransformer` with
  `removeDefaultMessage: true`: react-intl default texts are stripped from the
  bundle, so a message is only shown if its id exists in upstream's compiled
  translations (`npm run translate` extracts ids from every package's `lib/`).
- The language model loader requires the response content type
  `application/octet-stream` (`expectType`, `keybr-phonetic-model-loader`);
  model files have the `.data` extension, for which S3 uploads default to
  `binary/octet-stream`.
- For anonymous users (`user: null`, `publicUser.id: null`) settings are kept in
  localStorage (`keybr-settings-loader`) and results in IndexedDB
  (`keybr-result-loader`); no server call is made. Theme preferences are kept in
  a cookie, custom themes in localStorage.
- The page wrappers in `keybr-pages-browser/lib/pages/*.tsx` are ~10-line
  compositions of public package APIs (e.g. `ResultLoader` + `PracticePage`).
  `IntlLoader`, `ThemeProvider` and `ThemeSwitcher` live only in
  `keybr-pages-browser`. `NavMenu`, `SubMenu` and `Template` contain account,
  high-score, multiplayer, locale-switching and ad elements.
- Kept pages contain no links to account, high-score or multiplayer pages; the
  profile page shows profile sharing only for named users.
- The page-data `base` field is not used by browser code.
- `.gitignore` ignores every `build/` directory.
- Google Chrome is installed on the development machine and Node 26 provides
  a built-in `WebSocket` client.

## Goals / Non-Goals

**Goals:**
- Zero edits to upstream source files; all logic in a new package.
- One build artifact that is valid at every URL location.
- Reuse upstream pages and loaders through their public APIs so upstream
  improvements flow in.

**Non-Goals:**
- Changing upstream's server build, SSR or routing.
- Pre-rendering pages for search engines (the static app is client-rendered
  and asks not to be indexed).
- Upload/deploy automation (documented manually only).
- Choosing the typing language for the kids (German defaults are a follow-up;
  the typing language is upstream's existing setting).

## Decisions

### D1: New workspace package `packages/static-site` (`@keybr/static-site`)
Contains the static entry point, app shell (App, Template, NavMenu), static
page data, copied shell components, string table, webpack config, HTML
generation and the check scripts.
*Why:* keeps everything fork-specific in one place that upstream never touches,
so merges cannot conflict. *Alternative:* adding a build flag inside
`keybr-pages-browser` — rejected, it would edit upstream files in several
places.

### D2: Reuse upstream through public package APIs; copy three shell components
- Pages are composed in our route table from public package APIs, exactly as
  upstream's page wrappers do: `ResultLoader` + `PracticePage`,
  `ResultLoader` + `ProfilePage`, `TypingTestPage`, `HelpPage`, `LayoutsPage`
  (from `@keybr/page-*`, `@keybr/result-loader`).
- `IntlLoader`, `ThemeProvider` and `ThemeSwitcher` (with its stylesheet and
  the lazy theme designer import) are **copied** from `keybr-pages-browser`
  into `packages/static-site/lib/upstream/`, together with the menu
  stylesheet our `NavMenu` uses (D11), each with a header comment naming the
  source file and the upstream commit it was copied from.
- `SettingsLoader`, `Pages`, `PageDataContext`, `Root`, intl and theme
  utilities are imported from their packages' public APIs.
*Why:* importing another package's source files breaks the compile model
(see Context); the page wrappers are trivial to compose; the three copied
components total about 150 lines and change rarely upstream.
*Alternatives:* deep imports into `@keybr/pages-browser` — rejected, does not
compile; adding `main`/`types`/exports to `@keybr/pages-browser` — rejected,
edits upstream files for little gain. *Trade-off:* the copies can drift from
upstream; they are listed in `docs/fork.md` with a diff command to review
after each upstream merge.

### D3: Hash-based routing (`HashRouter`)
Routes live in the URL fragment (`index.html#/help`).
*Why:* the only routing scheme that works on *any* static web space without
rewrite or 404-fallback rules and independent of the location of
`index.html`. Upstream page components navigate via react-router links using
`Pages.*.path`, which work unchanged under `HashRouter` (verified: no
browser-side `href` to absolute paths except the excluded locale switcher).
*Alternatives:* `BrowserRouter` with runtime-detected basename plus copies of
`index.html` per route or a `404.html` trick — rejected: host-specific, more
files, breaks on unknown paths. Unknown and excluded routes redirect to the
practice page.

### D4: Location-independent assets via webpack `publicPath: "auto"`
Our webpack config imports upstream's exported config array, takes the
`browser` config and derives a new config from it (same loaders, rules,
`intlTransformer`, `DefinePlugin`, CSS extraction, split chunks), overriding
only:
- `entry`: just our static entry (no `server`, no `ads` entry),
- `output.path`: `packages/static-site/build/`, with all files emitted under
  `assets/` and `output.publicPath: "auto"` (webpack computes the asset URL at
  runtime from the loading script's location),
- plugins: drop the server `ManifestPlugin` and compression plugins (static
  hosts serve plain files; S3 does not negotiate `.br`/`.gz`), add our HTML
  generator and build-info constants (D9).

CSS is extracted with relative `url()`s (mini-css-extract with auto public
path), so fonts and images resolve relative to the stylesheet.
*Why:* reusing upstream's config means new loaders/rules upstream adds apply
to us too, without editing `webpack.config.js`. *Alternative:* copying
`webpack.config.js` — rejected, it would drift from upstream.

### D5: Generated `index.html` with relative references
A small webpack plugin in our package emits `index.html` at the top of the
output directory after compilation, containing: the entry's CSS and JS files
with relative URLs (`assets/<hash>.css`, `assets/<hash>.js`), favicon links
(the PNG favicons imported from `keybr-pages-server/assets/` as webpack
assets, plus `favicon.ico` copied from `root/public/`), the viewport meta, a
`<meta name="robots" content="noindex">`, a neutral title, and the root
element matching `Root.selector`. Page data is created at startup (D6).
*Why:* no server rendering is available; the shell is tiny and does not need
React SSR. *Alternative:* rendering upstream's `Shell` at build time —
rejected: it pulls in server-only code (`@fastr/headers`, bot detection), ad
and analytics components and absolute manifest paths.

### D6: Static page data
The page data is built in the browser at startup, not by a server:
`base: ""`, `user: null`, `publicUser: { id: null, name: "Anonymous",
imageUrl: null }`, `settings: null`, and `locale` from D7. Our shell provides
it through upstream's `PageDataContext` (rather than relying only on the
global `__PAGE_DATA__`), so it can update `locale` at runtime.
*Why:* this is exactly the anonymous-user state upstream already supports, so
settings and results go to localStorage/IndexedDB with no code change.

### D7: In-app UI language switching
- Available UI languages: upstream's `allLocales`, i.e. the UI translations
  included in the build. Removing a language from our deployment means
  removing it from that list and its translation file (an explicit,
  documented fork change), not filtering in the selector.
- Initial locale: a stored choice in localStorage (fork-specific key, e.g.
  `static-site.locale`) if present and available; otherwise the best match of
  `navigator.languages` using upstream's `selectLocale`; otherwise upstream's
  `defaultLocale` (English).
- Switching: our `NavMenu` contains a language selector listing all available
  languages with their names (upstream's `useIntlDisplayNames`); it is hidden
  when only one language is available. Selecting one stores it and updates
  the locale held in our shell's React state.
- Effect: our copy of `IntlLoader` reads `locale` from `usePageData()` and
  reloads translations when it changes, so the UI re-renders without a page
  reload. The shell also updates `<html lang dir>` and provides upstream's
  `PreferredLocaleContext`.
- The UI language never touches the typing language or layout settings.
*Why:* a parent can use English while the kids use German on the same
deployment, without URL prefixes (which need server routing) and without
editing upstream.

### D8: Fork-local string table for shell texts
Texts introduced by our shell (source code link, modification notice,
language selector label, "Anonymous") are not react-intl messages. They come
from a small typed table in our package (`lib/strings.ts`) with English and
German entries, looked up by the current locale with English fallback.
*Why:* the build strips react-intl default texts, so new message ids would
render as ids unless added to upstream's translation files — the most
conflict-prone files in the repo, and `npm run translate` would extract our
ids into them. A local table needs no upstream edit. *Alternative:* adding
our messages to upstream translations — rejected for merge safety. Texts
rendered by upstream components keep using upstream's translations.

### D9: Build info and source link
At build time our webpack config defines constants for the source repository
URL (default `https://github.com/HeinrichHartmann/keybr.com`, overridable by
environment variable) and the current commit (`git rev-parse HEAD`). The
`NavMenu` footer links "Source code" to `<repo>/tree/<commit>` and shows the
notice "Modified version of keybr.com · AGPL-3.0".
Before building, a small script checks the source state and prints a warning
(without failing the build) when the working tree has uncommitted changes or
the commit is not contained in any branch of the fork's remote (`git branch -r
--contains <commit>` for the remote pointing at the fork).
*Why:* AGPL requires offering the source of the deployed version; a link to
the exact commit satisfies this only if that commit is public.

### D10: Theme applied at startup
Before React renders, the entry reads the theme cookie (as `ThemeProvider`
does) and sets the theme data attributes on `document.documentElement`,
replacing what the server used to render.
*Why:* avoids a flash of the default theme.

### D11: Reduced shell
Our `Template` renders main content, `PortalContainer`, `Toaster` and our
`NavMenu` (no ad banners). Our `NavMenu` uses a copy of upstream's
`NavMenu.module.less` (listed with the copies from D2) and offers: practice, profile, typing test,
help, layouts, theme switcher, the UI language selector (D7), and the footer
from D9. Upstream's terms/privacy pages, Discord, mail, translation and
remove-ads links are omitted.

### D12: Content types for data files
- Deployment docs specify uploading `*.data` files with
  `--content-type application/octet-stream` (a separate `aws s3 sync` pass
  with `--exclude "*" --include "*.data"`), followed by the regular sync for
  all other files.
- The check server (D13) maps content types by extension like a typical
  static host and S3: known types by extension, unknown extensions as
  `binary/octet-stream` unless told to use the documented mapping. The runtime
  check runs with the documented mapping and, as a negative test, verifies
  that the S3 default would be detected.
*Why:* the app's loader rejects anything but `application/octet-stream`;
fixing it in the app would mean editing upstream loader code, while the
deployment fix is one documented command. *Alternative:* renaming the model
files to a recognized binary extension in our webpack rule — kept as a
fallback if the upload step proves error-prone, since some hosts still do
not map that extension.

### D13: Checks (static and runtime)
Both are Node scripts in `packages/static-site/scripts/` with no new
dependencies.
1. **Static reference check** (`check-static.js`): scans HTML and CSS strictly
   for absolute site paths (`href="/`, `src="/`, `url(/`, `"/assets/`), scans
   scripts only for absolute asset paths (`"/assets/`) to avoid false alarms
   from unused upstream code (e.g. `/_/sync/…` strings), and verifies that
   every statically referenced file exists.
2. **Runtime check** (`check-runtime.js`): starts a local static server that
   serves the output under `/a/b/typing/` with host-like content types (D12),
   launches the installed Chrome headless (path configurable by environment
   variable) with remote debugging, and drives it via the Chrome DevTools
   Protocol over Node's built-in `WebSocket`. It records all network
   requests while it: loads the practice page and types part of a lesson,
   navigates to help, typing test, profile and layouts, reloads
   `#/typing-test`, switches the UI language to German and back, and reloads.
   It fails on failed requests, requests outside the sub-path, `/_/` requests
   or websocket connections, and reports the exercised pages.
*Why:* lazily loaded files (word lists, books, models, translations) and
server calls are only visible at runtime; a static scan alone cannot prove
location independence. *Alternatives:* Playwright/Puppeteer — rejected as
large new dependencies; manual testing only — rejected as not repeatable.
*Trade-off:* the runtime check needs a local Chrome; it is a developer check,
not part of `npm test`.

### D14: Deployment policy before branding
`index.html` carries `noindex` and a neutral title. Until the branding
follow-up removes keybr naming and logos, deployments are private family
use only (unlisted URL, not linked or promoted). This is documented in the
package README and `docs/fork.md`.

### Upstream merge safety
- No upstream source file is edited; the new package imports upstream public
  APIs and derives its webpack config from upstream's at build time.
- Conflicts can only arise in `package-lock.json` (resolved by re-running
  `npm install`).
- Upstream refactors surface as compile errors in our package, never as
  merge conflicts.
- The three copied components are the only drift risk; `docs/fork.md` lists
  them with their source paths and a `git diff` command against upstream to
  run after each merge.

## Risks / Trade-offs

- [Copied components drift from upstream] → Listed in `docs/fork.md` with a
  diff command; reviewed after each upstream merge.
- [Upstream renames page package exports] → Compile fails in our package;
  fix the import.
- [Shared origin storage] Upstream stores settings under the generic
  localStorage key `settings` and uses a fixed IndexedDB name; deploying under
  a sub-path of a site that also uses these names, or two builds on one
  origin, would share data. → Acceptable for a family deployment on a site
  that is otherwise static; noted in `docs/fork.md`. Namespacing would need
  upstream edits and is deferred.
- [Wrong content type on upload] → Documented two-pass S3 upload; the
  runtime check detects the S3 default; fallback in D12.
- [Runtime check depends on local Chrome] → Path configurable; failure to
  launch Chrome is reported clearly as an environment problem.
- [Hash URLs look less clean] → Accepted trade-off for host independence.
- [Cookie path] The theme cookie is set for the page's path; harmless, as it
  is only read by the same app.
- [Bundle size] The build includes all languages' word lists and models as
  lazily loaded files (~36 MB total, loaded on demand). → Fine for static
  hosting; trimming languages can be a later change.
- [Shell texts only in English and German] → Other UI languages show our few
  shell texts in English; upstream texts remain fully translated.

## Migration Plan

Nothing to migrate: the static build is additive. Deployment: run the static
build (check for source warnings), run both checks, upload the output
directory to static web space with the documented content types (D12), on
an unlisted URL until the branding follow-up (D14). Rollback: remove the
files from the web space. Upstream's own build and server keep working
throughout.

## Implementation notes

Deviations from the plan above, made during implementation:

- **Root element (D5):** `index.html` has an empty `<body>`. The id of the root
  element is a css-module generated name (`Root.selector`), only known inside
  the bundle, so the entry creates the `<div>` with that id before rendering.
- **Page data providers (D6/D7):** `PageDataContext` at the top holds the
  runtime locale and anonymous user. `SettingsLoader`, `ResultLoader` and the
  page content below it, however, receive a second, stable page data object
  (created once with the initial locale), because both loaders memoize their
  storage on the page data object and would otherwise reload settings and
  results (remounting the typing page) on every UI language switch. Nothing
  in the kept pages reads the locale from page data except `IntlLoader`, which
  sits above and gets the live value. The shell (`Template`, `NavMenu`) reads
  the live value.
- **Page components:** the route table takes the page components as an
  optional prop (`pages`, defaulting to lazily loaded wrappers), so render
  tests can use stubs instead of the real practice and typing pages.
- **Shell styling:** a small `lib/NavMenu.module.less` (footer, language
  select) and `lib/Template.module.less` (two-column grid without ad areas)
  were added next to the copied `upstream/NavMenu.module.less`. The
  language selector is a native `<select>`.
- **Page titles:** a copy-free `Title` component (same behavior as upstream's
  `Title.tsx`) sets `document.title` from upstream's translated page titles.
- **Source-state warning (task 4.3):** the "silent on a clean pushed commit"
  half is verified by unit tests of the decision function with injected git
  outputs (`scripts/source-state.test.js`), not by a real clean pushed commit,
  since nothing may be committed during implementation. The warning for a
  dirty tree and an unpushed commit was observed by running the script.
- **Runtime check profile (D13):** Chrome uses a fixed profile directory
  `<tmpdir>/keybr-static-site-check-profile` (no recursive delete is done; each
  run uses a fresh random server port, hence a fresh origin and empty storage).
  An extra script `check-runtime-negative` runs the S3-default negative test
  (the check must fail with a content type problem), and the check also fails
  on uncaught page exceptions.
- **Test globs:** the package `test` script additionally runs
  `scripts/**/*.test.js` (unit tests of the content-type mapping, request
  classification and source-state decision).
- **Dependencies:** `react`, `react-dom`, `react-intl`, `react-router` and
  `@fastr/headers` are declared with the same version ranges as the root
  `package.json`.
- **Runtime check robustness (review fix):** `waitFor` in
  `scripts/check-runtime.js` now retries evaluation errors until its deadline
  (during navigation the document can briefly have no `body`), and the
  navigation steps wait for their link before clicking. Before this fix the
  check failed intermittently (1 of 3 runs in review); after it, 8 of 8 runs
  passed.
