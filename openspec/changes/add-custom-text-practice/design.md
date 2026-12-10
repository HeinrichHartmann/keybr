## Interaction

Open Custom Text with focus in the empty paste area, even when there is
history. Accept the plain-text clipboard payload only on user paste - or upload.
Following a valid paste, focus the trainer. Use the existing lesson length,
input behavior, font, and cleanup preferences. Walk forward through the
source once; never pad a short lesson by wrapping to the start.

## Segmentation and cleanup

Normalize line endings before identifying sections. A Markdown heading
starts a chapter; its wording is part of the typing material, its markup is
not. Three or more consecutive line breaks, including whitespace-only blank
lines, also start a chapter. Single line breaks and normal paragraph breaks
separate words without starting a chapter. Drop empty chapters.

Normalize common typographic punctuation to typeable equivalents. Remove
emoji and invisible formatting without joining neighboring words. Apply
the current typing language, keyboard, lowercase preference, and existing
punctuation-removal behavior. Split into lessons only after cleanup.

## Storage and integration

Keep the original plain text in browser storage under a fork-specific
namespace so replay can use the current cleanup settings. Show a short title
from the first heading or nonempty line; never render pasted HTML. A storage
failure must not prevent practice or imply the text was saved. No pasted
content belongs in a URL, network request, or the bundled book catalog.

Implement the route, parser, and history in `packages/static-site` using
public packages. No copied upstream lesson engine or new backend is needed.
