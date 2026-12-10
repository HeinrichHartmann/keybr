# Shared screen architecture

Every routed screen in the static app uses the same layout contract. The shell
owns placement; each screen supplies content and owns its behavior.

| Region | Owner | Contract |
| --- | --- | --- |
| Sidebar | `AppShell` | One dock for app navigation or Appearance sections. On narrow screens, the same navigation moves above the main panel. |
| Title | `ScreenFrame` | Required. Identify the active screen or material. Screens may supply context such as a chapter or breadcrumb. |
| Toolbar | `ScreenFrame` | Optional. Actions and controls for the active screen. |
| Content | `ScreenFrame` | Required. The primary activity or document. |
| BottomBar | `ScreenFrame` | Optional. Status and progress, not a second toolbar. |

`AppShell` also owns the main landmark and shared overlays. Screens compose a
`ScreenFrame` with React elements, not a global registry of toolbar actions.
The frame owns alignment, spacing, responsive placement, and omission of empty
regions. It has no route-specific branches. Title and Toolbar are separate
regions even when they share a row.

## Migration

1. Mount `AppShell` at the static router boundary. Move the existing navigation
   and overlay hosts into it without duplicating them.
2. Introduce `ScreenFrame` and migrate Help and the library picker first. Help
   needs only a title and content; the picker also has navigation context.
3. Migrate Guided, Words, Books, Custom Text, Profile, Typing Test, and Layouts,
   including their alternate states. Remove competing page headers, toolbars,
   and layout wrappers. In Books, put the active material in the shared title
   instead of wrapping Practice in another header.
4. Give all practice views one content position. Showing or hiding controls
   must not remount the typing surface. Keep session state, settings, and
   actions with the feature, not in the frame.
5. Check every route, including direct entry, keyboard navigation, and narrow
   layouts. Confirm that typing and navigation work, omitted regions take no
   space, and existing source and license disclosures remain reachable. Run
   the affected tests, type checks, lint, and static build; record upstream
   touch points in `docs/fork.md`.

This pass prioritizes clear component boundaries over matching the old DOM,
pixel layout, or internal component APIs. Do not retain duplicate layouts as
compatibility shims. Preserve user data and core flows. Visual polish, toolbar
contents, and typing-mode auto-hide belong to the subsequent editor-shell
work, not this migration.
