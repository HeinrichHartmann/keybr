## ADDED Requirements

### Requirement: Paste directly into practice
The sidebar SHALL offer a localized Custom Text destination with an empty,
focused paste area. A valid paste SHALL start typing practice without a
confirmation step.

#### Scenario: Paste and type
- **WHEN** a learner opens Custom Text and pastes formatted clipboard content with a plain-text representation
- **THEN** the first cleaned passage is ready to type without another click
- **AND** markup is not rendered as HTML

#### Scenario: Nothing typeable
- **WHEN** the paste has no typeable content after cleanup
- **THEN** the learner sees an explanation and can paste again
- **AND** no lesson or history entry is created

### Requirement: Respect text preferences
The trainer SHALL remove emoji and stray formatting, normalize whitespace
and typographic punctuation, and respect the current keyboard and the
existing lowercase and punctuation-removal settings.

#### Scenario: Preserve or simplify
- **WHEN** `“Hello!” 🌻 World` is pasted on an English keyboard with both cleanup settings off
- **THEN** the passage reads `"Hello!" World`
- **WHEN** the same source is practiced with both settings on
- **THEN** the passage reads `hello world`

### Requirement: Train chapters in source order
The trainer SHALL detect Markdown headings with one to six leading hashes
followed by whitespace, and runs of at least three line breaks, as chapter
boundaries. It SHALL present lessons in order without crossing chapters.

#### Scenario: Chapter boundaries
- **WHEN** a paste contains a normal paragraph break, then three line breaks, then a later `## Next` heading
- **THEN** the paragraph break stays within the first chapter, the larger gap begins the second, and the heading begins the third
- **AND** `Next` is typeable text but the heading hashes are not

#### Scenario: Finish a short final chapter
- **WHEN** a learner finishes the last words of a chapter
- **THEN** practice advances to the next chapter or indicates completion if there is none
- **AND** no words repeat to fill the lesson length

### Requirement: Separate local paste history
Custom Text SHALL list previously accepted texts in this browser. A learner
SHALL be able to reopen or remove an entry. Pasted texts SHALL NOT be
transmitted or added to Books.

#### Scenario: Return after reload
- **WHEN** a learner pastes a passage, reloads, and opens Custom Text
- **THEN** the paste area is empty and the passage is selectable under past texts
- **AND** reopening it uses the current cleanup preferences
- **AND** the passage does not appear in the book picker

#### Scenario: Remove a past text
- **WHEN** the learner removes an entry and reloads
- **THEN** that entry is absent and other past texts and books are unchanged

#### Scenario: History cannot be saved
- **WHEN** browser storage rejects a valid paste
- **THEN** practice still starts and the learner is told the text was not saved
