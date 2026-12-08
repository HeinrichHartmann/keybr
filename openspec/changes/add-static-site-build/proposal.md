# Proposal

## Why

We want to host our family version of keybr on plain static web space (for
example S3 next to a blog, possibly under a path like
`heinrichhartmann.com/typing-practice/`, location not decided) instead of
running a Node.js server with a database. Today the app only works behind its
own server: the HTML page is rendered by the server, assets are loaded from
the absolute path `/assets/`, routing uses real URL paths that need server-side
fallbacks, and the navigation offers features that need the server (login,
sync, high scores, multiplayer).

Upstream already keeps everything an anonymous user needs in the browser
(settings in localStorage, results in IndexedDB), so a server-less build is
achievable without changing how the app works for the user.

## What Changes

- Add a separate **static build** that produces one self-contained directory
  of static files (an `index.html` plus assets) that can be copied to any
  static web space and works unchanged from any URL location: domain root,
  any sub-folder, any host, with no build-time base path.
- The static app uses **hash-based routing** (e.g. `…/#/help`), so all pages
  and deep links work without any server-side rewrite or fallback rules.
- The static app is a **reduced app shell** of its own: it reuses upstream's
  pages (practice, typing test, own profile/statistics, help, layouts) and
  excludes everything that needs a server.
- The static app always runs as the **anonymous local user**: settings stay in
  localStorage, results in IndexedDB, nothing is sent to any server.
- The **UI language is switchable inside the app** (e.g. English for a parent,
  German for the kids): the choice is remembered in the browser, defaults to
  the browser's language, and does not use URL prefixes such as `/de/`.
- The static app shows a **source code link** to our public fork and a notice
  that it is a modified version of keybr.com (AGPL-3.0 compliance).
- Upstream's existing server build, server-rendered pages and behavior remain
  unchanged.

### Out of scope (deliberately dropped from the static build)

- Login, accounts, OAuth, e-mail sign-in, account page.
- Settings and result sync, public profiles and profile sharing.
- High scores and multiplayer.
- Payments (Paddle, premium), ads, analytics, Discord/mail/translation links.
- Not in this change, but planned as follow-ups: a "forget me" action,
  German defaults, the musical sound mode, custom/URL-loaded texts, renaming
  and branding of our deployment, and the actual upload/deploy automation.

### Upstream files touched

None of upstream's source files need to change. The static build is a new
workspace package with its own entry point, app shell and webpack
configuration that *imports* upstream's webpack configuration and pages
instead of editing them. The only shared files that change are:

- `package-lock.json` — regenerated because a new workspace package is
  added (unavoidable for any new package).
- `docs/fork.md` — new file documenting fork changes (not an upstream file).

The build output goes to a `build/` directory inside the new package, which
upstream's `.gitignore` already ignores, so `.gitignore` is not touched.

## Capabilities

### New Capabilities

- `static-deployment`: Producing a self-contained static build that runs from
  any URL location on any static web space, with client-side routing and no
  server requests.
- `static-app-shell`: The reduced, server-less application shell of the static
  build: which pages and navigation it offers, local-only user data, and the
  license/source notice.

### Modified Capabilities

None (no specs exist yet; upstream behavior is unchanged).

## Impact

- New workspace package (e.g. `packages/static-site`) with entry point, app
  shell, page data, webpack config and a small verification script.
- New build command (package-local npm script) producing an output directory
  of static files.
- Reuses upstream packages unchanged: `@keybr/pages-browser` (pages, theme and
  intl loaders via deep imports), page packages, settings and result loaders.
- No change to the server, the database, or upstream's `npm run build`.
- Users' data is per browser and per origin; deploying next to another app on
  the same origin shares that origin's localStorage namespace (see design).
