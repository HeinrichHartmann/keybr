# Design

## Context

See proposal.md for motivation. Relevant current state (observed in code):

- The HTML page is rendered by the server (`keybr-pages-server/lib/Shell.tsx`),
  which embeds a `__PAGE_DATA__` object (locale, user, public user, settings)
  and asset tags from a webpack manifest, and sets the theme as data attributes
  on `<html>`.
- The browser app (`keybr-pages-browser/lib/App.tsx`) reads `__PAGE_DATA__`,
  loads translations, settings and theme, and routes with `BrowserRouter` over
  real URL paths (`/help`, `/typing-test`, locale prefixes like `/de/…`).
- Webpack's browser build (`webpack.config.js`, config named `browser`) uses
  `publicPath: "/assets/"`, i.e. absolute site paths.
- For anonymous users (`user: null`, `publicUser.id: null`) settings are kept in
  localStorage (`keybr-settings-loader`) and results in IndexedDB
  (`keybr-result-loader`); no server call is made. Theme preferences are kept in
  a cookie, custom themes in localStorage.
- The page wrappers in `keybr-pages-browser/lib/pages/*.tsx` and the loaders
  (`IntlLoader`, `ThemeProvider`, `SettingsLoader`, `ResultLoader`) work
  without a server for anonymous users. `NavMenu`, `SubMenu` and `Template`
  contain account, high-score, multiplayer, locale-switching and ad elements.
- The page-data `base` field is not used by browser code.
- `.gitignore` ignores every `build/` directory.

## Goals / Non-Goals

**Goals:**
- Zero edits to upstream source files; all logic in a new package.
- One build artifact that is valid at every URL location.
- Reuse upstream pages and loaders so upstream improvements flow in.

**Non-Goals:**
- Changing upstream's server build, SSR or routing.
- Pre-rendering pages for search engines (the static app is client-rendered).
- Upload/deploy automation (documented manually only).

## Decisions

### D1: New workspace package `packages/static-site` (`@keybr/static-site`)
Contains the static entry point, app shell (App, Template, NavMenu), static
page data, webpack config, HTML generation and the verification script.
*Why:* keeps everything fork-specific in one place that upstream never touches,
so merges cannot conflict. *Alternative:* adding a build flag inside
`keybr-pages-browser` — rejected, it would edit upstream files in several
places.

### D2: Reuse upstream internals via imports, not copies
The shell imports upstream building blocks directly: page wrappers from
`@keybr/pages-browser/lib/pages/*.tsx`, `IntlLoader`, `ThemeProvider` and
`ThemeSwitcher` from `@keybr/pages-browser/lib/…`, `SettingsLoader`,
`ResultLoader`, `Pages`, `PageDataContext`, `Root`. Only the parts that contain
server features (`App`'s route table, `Template`, `NavMenu`, `SubMenu`) are
re-implemented in our package as small, reduced versions.
*Why:* upstream changes to pages and loaders are picked up automatically.
*Trade-off:* deep imports depend on upstream's internal file layout; if
upstream moves a file, our compile fails loudly and the fix is a one-line
import change — acceptable and easy to detect.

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
`DefinePlugin`, CSS extraction, split chunks), overriding only:
- `entry`: just our static entry (no `server`, no `ads` entry),
- `output.path`: `packages/static-site/build/`, with all files emitted under
  `assets/` and `output.publicPath: "auto"` (webpack computes the asset URL at
  runtime from the loading script's location),
- plugins: drop the server `ManifestPlugin` and compression plugins (static
  hosts serve plain files; S3 does not negotiate `.br`/`.gz`), add our HTML
  generator.

CSS is extracted with relative `url()`s (mini-css-extract with auto public
path), so fonts and images resolve relative to the stylesheet.
*Why:* reusing upstream's config means new loaders/rules upstream adds apply
to us too, without editing `webpack.config.js`. *Alternative:* copying
`webpack.config.js` — rejected, it would drift from upstream.

### D5: Generated `index.html` with relative references
A small webpack plugin in our package emits `index.html` at the top of the
output directory after compilation, listing the entry's CSS and JS files with
relative URLs (`assets/<hash>.css`, `assets/<hash>.js`), the favicon and a
`<div>` root matching `Root.selector`. Page data is created at startup (D6).
*Why:* no server rendering is available; the shell is tiny and does not need
React SSR. *Alternative:* rendering upstream's `Shell` at build time —
rejected: it pulls in server-only code (`@fastr/headers`, bot detection), ad
and analytics components and absolute manifest paths.

### D6: Static page data
The page data is built in the browser at startup, not by a server:
`base: ""`, `user: null`, `publicUser: { id: null, name: "Anonymous",
imageUrl: null }`, `settings: null`, and `locale` from D10. Our shell provides
it through upstream's `PageDataContext` (rather than relying only on the
global `__PAGE_DATA__`), so it can update `locale` at runtime.
*Why:* this is exactly the anonymous-user state upstream already supports, so
settings and results go to localStorage/IndexedDB with no code change.

### D10: In-app UI language switching
- Initial locale: a stored choice in localStorage (fork-specific key, e.g.
  `static-site.locale`) if present and valid; otherwise the best match of
  `navigator.languages` against upstream's `allLocales` using upstream's
  `selectLocale`; otherwise upstream's `defaultLocale` (English).
- Switching: our `NavMenu` contains a small language selector listing
  `allLocales` with their names (upstream's `useIntlDisplayNames`). Selecting
  one stores it and updates the locale held in our shell's React state.
- Effect: upstream's `IntlLoader` reads `locale` from `usePageData()` and
  reloads translations when it changes, so the UI re-renders in the new
  language without a reload. The shell also updates `<html lang dir>` and
  provides upstream's `PreferredLocaleContext`.
- Typing language and keyboard layout stay independent upstream settings.
*Why:* serves a family where a parent uses English and the kids German on the
same deployment, without URL prefixes (which would need server routing) and
without editing upstream. *Alternative:* fixed build-time locale — rejected by
the user; URL-prefix locales (`/de/…`) — needs server rewrites.

### D7: Theme applied at startup
Before React renders, the entry reads the theme cookie (as upstream's
`ThemeProvider` does) and sets the theme data attributes on
`document.documentElement`, replacing what the server used to render.
*Why:* avoids a flash of the default theme and keeps upstream's
`ThemeProvider` unchanged.

### D8: Reduced shell with license notice
Our `Template` renders main content, `PortalContainer`, `Toaster` and our
`NavMenu` (no ad banners). Our `NavMenu` reuses upstream's menu styles and
offers: practice, profile, typing test, help, layouts, theme switcher, the
UI language selector (D10), and a footer with "Source code" (link to the fork on GitHub), "Modified version of
keybr.com · AGPL-3.0", and upstream's terms/privacy pages are omitted.
The repository URL is a build-time constant with a default pointing to
`https://github.com/HeinrichHartmann/keybr.com`.

### D9: Verification script
`packages/static-site/scripts/check.js` (Node, no new dependencies):
1. scans the output for absolute site paths (`"/assets/`, `url(/`,
   `href="/`, `src="/`) and fails naming the file;
2. starts a local static file server that serves the output under a nested
   path (e.g. `/a/b/typing/`), requests `index.html` and every file it and the
   CSS reference, and fails on any 404 or any request outside the sub-path.
A browser-level smoke test (practice page renders, navigation works) is done
manually with the dev tools during implementation; automated browser testing
is not added.

### Upstream merge safety
- No upstream source file is edited; the new package only imports upstream.
- Our webpack config derives from upstream's at build time, so upstream build
  changes apply automatically.
- Conflicts can only arise in `package-lock.json` (resolved by re-running
  `npm install`). Breakage from upstream refactors shows up as compile errors
  in our package, never as merge conflicts.

## Risks / Trade-offs

- [Deep imports break when upstream moves files] → Compile fails in our
  package; fix the import path. Listed in `docs/fork.md`.
- [Shared origin storage] Upstream stores settings under the generic
  localStorage key `settings` and uses a fixed IndexedDB name; deploying under
  a sub-path of a site that also uses these names, or two builds on one
  origin, would share data. → Acceptable for a family deployment on a site
  that is otherwise static; note it in `docs/fork.md`. Namespacing would need
  upstream edits and is deferred.
- [Hash URLs look less clean] → Accepted trade-off for host independence.
- [Cookie path] The theme cookie is set for the page's path; harmless, as it
  is only read by the same app.
- [Bundle size] The build includes all languages' word lists and models as
  lazily loaded files (~36 MB total, loaded on demand). → Fine for static
  hosting; trimming languages can be a later change.
- [No SEO / no-JS content] The page is fully client-rendered. → Not a goal.

## Migration Plan

Nothing to migrate: the static build is additive. Deployment: run the static
build, run the check, copy the output directory to any static web space
(e.g. `aws s3 sync packages/static-site/build/ s3://<bucket>/<path>/`).
Rollback: remove the files from the web space. Upstream's own build and
server keep working throughout.
