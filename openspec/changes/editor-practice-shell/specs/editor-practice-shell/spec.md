## ADDED Requirements

### Requirement: Editor regions
The static practice workspace SHALL separate destinations in a collapsible left sidebar, active material in a single-line title, formatting and commands in a top toolbar, the passage in the center, and contextual statistics in a bottom strip.

#### Scenario: Choosing material
- **WHEN** the learner opens the sidebar
- **THEN** language and layout setup precede content destinations, and practice material, the typing test, progress and preferences are distinguishable
- **AND** Custom Text is separate from the Library

#### Scenario: Reading the workspace
- **WHEN** a guided lesson or book chapter is open
- **THEN** the title identifies the activity or book and its focus key or chapter when available
- **AND** the bottom strip shows applicable context, available last-exercise statistics and the daily goal, with detailed metrics available on demand

### Requirement: Default toolbar
The practice toolbar SHALL offer view, font, adjacent font size, sound mode and theme behind one speaker button, separate lesson settings and guided help, and a right-aligned Restart and Skip pair.

#### Scenario: Formatting a passage
- **WHEN** a learner changes font, size, view or playback during a passage
- **THEN** the change takes effect without losing the text, caret position or accumulated input
- **AND** the font picker preserves existing remote-font consent and the chosen font size survives reload

#### Scenario: Commands on a narrow screen
- **WHEN** full labels and controls no longer fit on one row
- **THEN** compact controls or a disclosure keep every command reachable without horizontal scrolling and keep Restart and Skip together
- **AND** icon-only actions have localized accessible names, keyboard focus indication and explanatory text on hover or focus

#### Scenario: Restart versus Skip
- **WHEN** Restart is activated
- **THEN** the learner starts the same passage from its beginning
- **WHEN** Skip is activated
- **THEN** the trainer advances rather than repeating the passage or navigating browser history

### Requirement: Automatic typing focus
The workspace SHALL show setup controls before typing, hide nonessential controls during typing, and reveal them on deliberate interaction without changing the saved view or resetting the exercise.

#### Scenario: Starting and pausing
- **WHEN** the first passage input is accepted
- **THEN** the sidebar, toolbar and nonessential statistics disappear without shifting the passage, moving its caret or removing an explicitly selected typing aid
- **AND** a pause or incidental pointer jitter does not reveal them

#### Scenario: Returning to controls
- **WHEN** the learner deliberately moves the pointer, presses Escape, tabs to a control or taps outside the typing target
- **THEN** controls are available without losing progress, including when window focus changes
- **AND** pointer movement alone does not remove typing focus

#### Scenario: Using a menu and resuming
- **WHEN** the learner interacts with an open menu
- **THEN** it remains visible until dismissed or a choice is made, and Escape dismisses it without restarting
- **WHEN** the learner resumes passage input
- **THEN** controls hide again without a timer or explicit mode switch
