# Tasks

## 0. Prerequisite

- [x] 0.1 Archive `add-static-site-build` (OpenSpec archive workflow) so `openspec/specs/static-app-shell/spec.md` exists; verify `openspec validate unify-language-selector` passes

## 1. Language setups

- [x] 1.1 Add `@keybr/keyboard`, `@keybr/settings`, `@keybr/lesson`, `@keybr/content` as dependencies of `@keybr/static-site` (and tsconfig references as in the package's existing pattern); verify `npx lage compile --scope @keybr/static-site` succeeds
- [x] 1.2 Create `lib/language-setups.ts` with the `LanguageSetup` type and the English/German table (design D1), plus fork-local typing test props with upstream's keys (D3); add unit tests: every setup's id is in `allLocales`, layout matches the language, book language matches; the three typing test key strings occur in `packages/page-typing-test/lib/settings.ts`; verify with `npm test` in the package
- [x] 1.3 Implement `applySetup(settings, setup)` (D2) with unit tests: German setup sets language DE, layout DE_DE, typing test language DE, both books to the German book with paragraph index 0; re-applying the same setup keeps the paragraph indexes; lesson type unchanged; verify with `npm test`

## 2. Switch and first visit

- [x] 2.1 Change `availableLocales` in `lib/locale.ts` to the setup ids; update `locale.test.ts` (stored unsupported locale such as `ko` falls back; German browser → `de`; other browsers → `en`); verify with `npm test`
- [x] 2.2 Add `lib/LanguageSwitch.tsx` with `useSwitchLanguage()` (D4) and use it in `NavMenu`'s selector; update `NavMenu.test.tsx`: exactly English and German offered, selecting German updates the settings (language, layout) and the UI locale; verify with `npm test`
- [x] 2.3 Add `FirstVisitLanguage` (D5) inside `SettingsLoader` in `App`; tests in `App.test.tsx`: with no stored choice and a German browser the settings get the German setup and the choice is stored; with a stored choice the settings are not changed; verify with `npm test`

## 3. Checks and docs

- [x] 3.1 Extend `scripts/check-runtime.js`: after switching to German, verify the practice keyboard's top letter row starts with `QWERTZ` and the lesson text changed; after switching back to English, verify `QWERTY`; verify `npm run build-static -w @keybr/static-site && npm run check-runtime -w @keybr/static-site` passes
- [x] 3.2 Update `docs/fork.md` (language setups, the typing-test setting-key coupling to re-check after upstream merges; still no touched upstream files) and the language section of `packages/static-site/README.md` if present; verify listed paths exist
- [x] 3.3 Full verification: `npx eslint packages/static-site`, `npm test` in the package, `npm run build-static`, `npm run check-static`, `npm run check-runtime`; `git status` shows no changes to upstream source files

## Workflow follow-up

- Push to a feature branch, PR, merge → GitHub Pages redeploys; check the live site switches German/English including the layout.
- Archive `unify-language-selector`.
