## Why

The static practice page mixes choosing material, formatting the passage, operating the trainer, and reading statistics. Adopt the familiar layout of a document editor: choose **what** to type at the left, adjust **how** it appears at the top, type in the center, and glance at progress at the bottom.

## What Changes

- One collapsible sidebar for setup and destinations; one short title identifying the active material.
- A compact top toolbar with a proposed default inventory, and a bottom status strip instead of a dashboard above the passage.
- Automatic focus while typing. The controls remain in predictable places when revealed; neither revealing them nor changing formatting restarts the passage.

## Capabilities

- New: `editor-practice-shell` for the static fork's practice workspace.

## Impact and exclusions

This is a proposal, not a UI rollout. Keep existing routes, content, bookmarks, scoring, language behavior and font consent. The typing test and profile remain destinations; redesigning their screens, adding statistics, changing lesson generation, and adopting a new UI framework are out of scope.

Put fork-specific layout and controls in new files. Expected integration points under `packages/page-practice/lib/practice/` are `Presenter.tsx` (the layout owns the input), `Controller.tsx` (existing reset and focus bindings) and `PracticeScreen.tsx` (lesson lifetime). A shell wrapper alone cannot change those behaviors. Keep those hooks opt-in for the static build; no upstream widget or stylesheet changes are proposed.
