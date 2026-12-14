// Writes library/README.md: the list of texts in library/texts, from their
// front matter. Usage: node library/scripts/readme.mjs  (make readme)

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { splitFrontMatter } from "../../packages/static-site/scripts/texts.js";

const library = join(dirname(fileURLToPath(import.meta.url)), "..");
const texts = readdirSync(join(library, "texts"))
  .filter((name) => name.endsWith(".md"))
  .map((name) => {
    const source = readFileSync(join(library, "texts", name), "utf8");
    const { meta, body } = splitFrontMatter(source, name);
    return { meta, chars: body.length };
  })
  .sort(
    (a, b) =>
      a.meta.language.localeCompare(b.meta.language) ||
      a.meta.collection.localeCompare(b.meta.collection) ||
      (a.meta.order ?? 1000) - (b.meta.order ?? 1000) ||
      a.meta.id.localeCompare(b.meta.id),
  );

const cell = (s) => String(s ?? "").replaceAll("|", "\\|");
const rows = texts.map(({ meta, chars }) =>
  [
    `\`${meta.id}\``,
    cell(meta.title),
    cell(meta.author),
    meta.language,
    cell(meta.collection),
    `${Math.round(chars / 1000)}k`,
    meta.source ? `[source](${meta.source})` : "",
  ].join(" | "),
);

writeFileSync(
  join(library, "README.md"),
  `# Library

The texts of the typing library, one Markdown file per text in \`texts/\`
(front matter: \`id\`, \`title\`, \`language\`, \`author\`, \`collection\`, \`source\`,
optional \`edition\`, \`numberedVerses\`, \`lineBreaks\`, \`cover\`). A blank line
separates paragraphs, \`# Heading\` lines start chapters. With
\`numberedVerses: true\` every paragraph is one verse and starts with its
reference, for example \`3. In ipso vita erat\`.

All texts are public domain or original. The original sources are not part of
the repository: \`make fetch\` downloads them into \`sources/\` (git-ignored)
and checks them against \`sources.lock\`. \`scripts/\` holds the converters that
turn a source into a text, for example \`books-gospels.mjs\`.

    make fetch    # download the sources
    make texts    # regenerate the generated files from texts/
    make check    # fail if the generated files are out of date
    make readme   # regenerate this list

\`make texts\` and \`make check\` also lint the layout and print warnings, never
errors: every paragraph should fit a box of 10 lines of 80 characters. Prose
is word-wrapped to the box; a poem, song or gospel passage keeps its own lines.
To accept a long paragraph, write \`<!-- lint: long -->\` on the line above it.
The box is \`lintBox\` in \`packages/static-site/scripts/texts.js\`.

## Texts (${texts.length})

Id | Title | Author | Lang | Collection | Size | Source
--- | --- | --- | --- | --- | --- | ---
${rows.join("\n")}
`,
);
