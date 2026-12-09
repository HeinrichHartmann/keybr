# Tasks

## 1. Package scaffolding

- [x] 1.1 Create `packages/static-site` (`@keybr/static-site`, private, `type: module`) with `package.json` (deps: `@keybr/page-practice`, `@keybr/page-typing-test`, `@keybr/page-profile`, `@keybr/page-help`, `@keybr/page-layouts`, `@keybr/pages-shared`, `@keybr/result-loader`, `@keybr/settings-loader`, `@keybr/intl`, `@keybr/themes`, `@keybr/theme-designer`, `@keybr/widget`, `@keybr/debug`, `@fastr/headers`, `react`, `react-dom`, `react-router`, `react-intl`; scripts `compile`, `test` copied from `keybr-pages-browser`'s test script with the same `--import` test environments, `build-static`, `build-static-dev`, `check-static`, `check-runtime`), `tsconfig.json` modeled on `keybr-pages-browser`, and `lib/`; run `npm install` and verify `npx lage compile --scope @keybr/static-site` succeeds and `package-lock.json` is the only other changed file

## 2. Copied upstream components

- [x] 2.1 Copy `IntlLoader`, `ThemeProvider`, `ThemeSwitcher` (with stylesheet and lazy theme designer import) and `NavMenu.module.less` from `keybr-pages-browser/lib/` into `packages/static-site/lib/upstream/`, adjusting only import paths, each with a header comment naming the source path and upstream commit; verify the package compiles and `git diff --stat -- packages/keybr-pages-browser` is empty

## 3. Static app shell

- [x] 3.1 Implement `lib/strings.ts` (typed English/German table for shell texts: source code, modification notice, language selector label, "Anonymous"; lookup by locale with English fallback) with unit tests for German, English and fallback lookups; verify with `npm test` in the package
- [x] 3.2 Implement locale selection and page data in `lib/locale.ts` (available locales from upstream `allLocales`; stored choice under `static-site.locale` → `navigator.languages` via `selectLocale` → `defaultLocale`; anonymous page data per design D6) with unit tests for stored, browser-matched, unsupported and invalid stored values; verify with `npm test`
- [x] 3.3 Implement the theme bootstrap (read theme cookie, set theme data attributes on `<html>`) and `<html lang dir>` updates, with a unit test for applying attributes; verify with `npm test`
- [x] 3.4 Implement `Template` (main, `PortalContainer`, `Toaster`, nav; no ad banners) and `NavMenu` (practice, profile, typing test, help, layouts, theme switcher, language selector listing all available languages and hidden when only one is available, footer with source link to `<repo>/tree/<commit>` and modification notice from the string table); add render tests asserting offered entries are present, account/high-scores/multiplayer/sign-in entries are absent, the footer link points to the injected commit, and German shell texts appear when the locale is German; verify with `npm test`
- [x] 3.5 Implement `App` with `PageDataContext` holding the runtime locale, `PreferredLocaleContext`, the copied `IntlLoader` and `ThemeProvider`, `SettingsLoader`, and a `HashRouter` route table composing pages from public APIs (`ResultLoader`+`PracticePage` as index, `ResultLoader`+`ProfilePage`, `TypingTestPage`, `HelpPage`, `LayoutsPage`) with all other paths redirecting to practice; add render tests that `#/account` and `#/multiplayer` render practice and that switching the locale changes the shell texts without changing typing settings; verify with `npm test`
- [x] 3.6 Add `lib/entry.ts` (global styles as upstream's entry does, theme bootstrap, favicon asset imports from `keybr-pages-server/assets/`, mount `App` into `Root.selector`); verify `npx lage compile --scope @keybr/static-site` and `npx eslint packages/static-site` pass

## 4. Static build

- [x] 4.1 Add `packages/static-site/webpack.config.js` deriving from upstream's exported `browser` config: our entry only, output to `packages/static-site/build/` with files under `assets/`, `publicPath: "auto"`, no `ManifestPlugin`/compression plugins, build-info constants for repository URL (env-overridable) and commit; verify `npm run build-static-dev -w @keybr/static-site` completes and `git diff --stat -- webpack.config.js` is empty
- [x] 4.2 Add the HTML generator plugin emitting `build/index.html` with relative CSS/JS/favicon references, viewport meta, `noindex` robots meta, neutral title and root element, and copying `root/public/favicon.ico` into the output; verify the generated `index.html` contains `noindex` and no `href="/` or `src="/` references
- [x] 4.3 Add the pre-build source-state script (warn on uncommitted changes or a commit not contained in any branch of the fork remote) and wire it into `build-static`; verify it warns with a dirty tree and is silent on a clean commit pushed to the fork
- [x] 4.4 Verify the production build: `npm run build-static -w @keybr/static-site` succeeds, and upstream `npm run build` still succeeds with the same file set in `root/public/assets` as before the change

## 5. Checks

- [x] 5.1 Implement `scripts/check-static.js` per design D13.1 (strict HTML/CSS scan, script scan for absolute asset paths only, statically referenced files exist); verify it passes on a fresh build and fails, naming the file, when a test file containing `"/assets/x.js"` is placed in the output
- [x] 5.2 Implement the local static server used by the runtime check (serves the output under `/a/b/typing/`, content types by extension like S3: unknown extensions as `binary/octet-stream`, optional documented mapping `*.data` → `application/octet-stream`); verify with a unit test of the content-type mapping
- [x] 5.3 Implement `scripts/check-runtime.js` per design D13.2 (headless Chrome via CDP over Node's `WebSocket`, Chrome path configurable): exercise practice typing, navigation to help/typing test/profile/layouts, reload of `#/typing-test`, UI language switch to German and back, reload; fail on failed requests, requests outside the sub-path, `/_/` requests or websockets; verify it passes on a fresh build with the documented mapping
- [x] 5.4 Add the negative test: run the runtime check with the S3 default content type for `*.data` and verify it fails reporting the content-type problem for the language model files

## 6. Documentation

- [x] 6.1 Create `docs/fork.md` listing fork-specific files, every touched upstream file (`package-lock.json` only), the copied components with source paths and the `git diff` command to review them after upstream merges, the shared-origin storage caveat, the deployment policy before branding, and how to merge upstream; verify the listed paths exist
- [x] 6.2 Add `packages/static-site/README.md` documenting build, source warning, both checks, and deployment (two-pass `aws s3 sync` with `--content-type application/octet-stream` for `*.data`, generic copy instructions for other hosts, unlisted URL and `noindex` until branding); verify the documented build and check commands run as written

## 7. Integration check

- [x] 7.1 Run full verification: `npm run compile`, `npx eslint packages/static-site`, `npm test` for `@keybr/static-site`, `npm run build-static -w @keybr/static-site`, `npm run check-static -w @keybr/static-site` and `npm run check-runtime -w @keybr/static-site`; all pass and `git status` shows no changes to upstream source files

## Workflow follow-up

- Review the result, then archive the change with the OpenSpec archive workflow.
- Push to a feature branch on the fork and merge via pull request (never push to master).
