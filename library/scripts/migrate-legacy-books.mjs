// One-time migration of the books that existed before the Markdown library
// (see texts/README.md): reads the legacy generated data files, the old
// text files of the songbook and the Goethe poems from a git revision, writes
// them as `texts/*.md`, and verifies that nothing was lost.
//
// Usage:
//   node scripts/migrate-legacy-books.mjs --write    # write texts/*.md
//   node scripts/migrate-legacy-books.mjs            # verify against the revision
//   node scripts/migrate-legacy-books.mjs --ref <git-revision>
//
// The default revision is the last commit before the Markdown library.

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildLibrary, loadTexts, renderText, textsDir } from "../../packages/static-site/scripts/texts.js";

const args = process.argv.slice(2);
const write = args.includes("--write");
const ref = args.includes("--ref")
  ? args[args.indexOf("--ref") + 1]
  : "5027ae3f";

const git = (path) =>
  execFileSync("git", ["show", `${ref}:${path}`], {
    encoding: "utf-8",
    maxBuffer: 1 << 28,
  });
const gitList = (path) =>
  execFileSync(
    "git",
    ["ls-tree", "--full-tree", "--name-only", ref, `${path}/`],
    {
      encoding: "utf-8",
    },
  )
    .split("\n")
    .filter((name) => name !== "")
    .map((name) => name.slice(path.length + 1));

const site = "packages/static-site";
const data = "packages/keybr-content-books/lib/data";

const gutenberg = (n) => `https://www.gutenberg.org/ebooks/${n}`;
const webBible = "https://ebible.org/Scriptures/eng-web_usfm.zip";
const lutherBible = "https://ebible.org/Scriptures/deu1912_usfm.zip";

// Title and author are those of the `Book` constants, verified below.
const books = {
  "en-alice-wonderland": ["fiction", gutenberg(11)],
  "en-jekyll-hyde": ["fiction", gutenberg(43)],
  "en-call-wild": ["fiction", gutenberg(215)],
  "en-dhammapada": ["wisdom", gutenberg(2017)],
  "en-wizard-of-oz": ["fiction", gutenberg(55)],
  "en-peter-pan": ["fiction", gutenberg(16)],
  "en-wind-in-the-willows": ["fiction", gutenberg(289)],
  "en-looking-glass": ["fiction", gutenberg(12)],
  "en-treasure-island": ["fiction", gutenberg(120)],
  "en-gospel-of-buddha": ["wisdom", gutenberg(35895)],
  "en-tao-te-ching": ["wisdom", gutenberg(216)],
  "en-meditations": ["wisdom", gutenberg(2680)],
  "es-marianela": ["fiction", gutenberg(17340)],
  "de-alice-wonderland": [
    "fiction",
    gutenberg(19778),
    { cover: "en-alice-wonderland" },
  ],
  "fr-alice-wonderland": ["fiction", gutenberg(55456)],
  "en-matthew": [
    "bible/new-testament",
    webBible,
    { edition: "World English Bible", order: 1 },
  ],
  "en-mark": [
    "bible/new-testament",
    webBible,
    { edition: "World English Bible", order: 2 },
  ],
  "en-luke": [
    "bible/new-testament",
    webBible,
    { edition: "World English Bible", order: 3 },
  ],
  "en-john": [
    "bible/new-testament",
    webBible,
    { edition: "World English Bible", order: 4 },
  ],
  "de-matthew": [
    "bible/new-testament",
    lutherBible,
    { edition: "Lutherbibel 1912", order: 1 },
  ],
  "de-mark": [
    "bible/new-testament",
    lutherBible,
    { edition: "Lutherbibel 1912", order: 2 },
  ],
  "de-luke": [
    "bible/new-testament",
    lutherBible,
    { edition: "Lutherbibel 1912", order: 3 },
  ],
  "de-john": [
    "bible/new-testament",
    lutherBible,
    { edition: "Lutherbibel 1912", order: 4 },
  ],
};

// Titles and authors of the standalone songs and poems.
const songs = {
  "01-o-du-froehliche": [
    "de-song-o-du-froehliche",
    "Johannes Daniel Falk, Heinrich Holzschuher",
  ],
  "02-stille-nacht": ["de-song-stille-nacht", "Joseph Mohr"],
  "03-morgen-kinder": ["de-song-morgen-kinder", "Karl Friedrich Splittegarb"],
  "04-leise-rieselt-der-schnee": [
    "de-song-leise-rieselt-der-schnee",
    "Eduard Ebel",
  ],
  "05-es-ist-ein-ros-entsprungen": [
    "de-song-es-ist-ein-ros-entsprungen",
    "Friedrich Layriz (Textfassung von 1844), 16. Jahrhundert",
  ],
};
const poems = {
  "01-heidenroeslein": "de-goethe-heidenroeslein",
  "02-gefunden": "de-goethe-gefunden",
  "03-mailied": "de-goethe-mailied",
  "04-der-fischer": "de-goethe-der-fischer",
  "05-wandrers-nachtlied": "de-goethe-wandrers-nachtlied",
  "06-ein-gleiches": "de-goethe-ein-gleiches",
  "07-erlkoenig": "de-goethe-erlkoenig",
  "08-der-zauberlehrling": "de-goethe-der-zauberlehrling",
};

/** The `Book` constants of the revision: id, language, title, author. */
function legacyConstants() {
  const source = git("packages/keybr-content/lib/books/book.ts");
  const result = new Map();
  const pattern =
    /\/\* id= \*\/ "([^"]+)",\s*\/\* language= \*\/ Language\.(\w+),\s*\/\* title= \*\/ "([^"]+)",\s*\/\* author= \*\/ "([^"]+)"/g;
  for (const m of source.matchAll(pattern)) {
    result.set(m[1], {
      language: m[2].toLowerCase(),
      title: m[3],
      author: m[4],
    });
  }
  return result;
}

/** A song or poem file of the revision: header, then stanzas as lines. */
function parseLegacyText(source) {
  const [head, ...stanzas] = source.trim().split(/\r?\n\s*\r?\n/);
  const header = new Map();
  for (const line of head.split(/\r?\n/)) {
    const m = /^(Titel|Text|Quelle):\s*(.+)$/.exec(line);
    header.set(m[1], m[2].trim());
  }
  return {
    title: header.get("Titel"),
    credits: header.get("Text"),
    source: header.get("Quelle"),
    stanzas: stanzas
      .map((stanza) =>
        stanza
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line !== ""),
      )
      .filter((lines) => lines.length > 0),
  };
}

function legacyContent(id) {
  return JSON.parse(git(`${data}/${id}.json`));
}

const constants = legacyConstants();
const outputs = new Map();

for (const [id, [collection, source, extra = {}]] of Object.entries(books)) {
  const { language, title, author } = constants.get(id);
  const meta = { id, title, language, author, collection, source, ...extra };
  const chapters = legacyContent(id).map(([title, paragraphs]) => ({
    title,
    id: null,
    paragraphs,
  }));
  outputs.set(id, { meta, chapters });
}

const anthologies = [
  {
    id: "de-weihnachtslieder",
    dir: "songbook",
    collection: "songs/christmas",
    files: songs,
  },
  {
    id: "de-goethe-gedichte",
    dir: "goethe",
    collection: "poetry",
    files: poems,
  },
];
for (const { id, dir, collection, files } of anthologies) {
  const { language, title, author } = constants.get(id);
  const includes = [];
  const names = gitList(`${site}/${dir}`).filter((name) =>
    /^\d+-.*\.txt$/.test(name),
  );
  names.sort();
  for (const [index, name] of names.entries()) {
    const key = name.replace(/\.txt$/, "");
    const text = parseLegacyText(git(`${site}/${dir}/${name}`));
    const [songId, songAuthor] = Array.isArray(files[key])
      ? files[key]
      : [files[key], author];
    includes.push(songId);
    outputs.set(songId, {
      meta: {
        id: songId,
        title: text.title,
        language,
        author: songAuthor,
        collection,
        source: text.source,
        credits: text.credits,
        cover: id,
        order: index + 1,
      },
      chapters: [{ title: text.title, id: null, paragraphs: text.stanzas }],
    });
  }
  outputs.set(id, {
    meta: { id, title, language, author, collection, hidden: true, includes },
    chapters: [],
  });
}

if (write) {
  mkdirSync(textsDir, { recursive: true });
  for (const [id, { meta, chapters }] of outputs) {
    writeFileSync(join(textsDir, `${id}.md`), renderText(meta, chapters));
  }
  console.log(`migrate-legacy-books: wrote ${outputs.size} files`);
}

// Verify: the library built from texts/ against the revision.
const library = buildLibrary(loadTexts());
let failures = 0;
const fail = (message) => {
  console.error(`FAIL ${message}`);
  failures += 1;
};
const legacyIds = [...constants.keys()];
for (const id of legacyIds) {
  const entry = library.entries.find((entry) => entry.id === id);
  if (entry == null) {
    fail(`${id}: missing`);
    continue;
  }
  const actual = JSON.stringify(library.contents.get(id));
  const expected = JSON.stringify(legacyContent(id));
  if (actual !== expected) {
    fail(`${id}: content differs`);
  }
  const { language, title, author } = constants.get(id);
  if (
    entry.language !== language ||
    entry.title !== title ||
    entry.author !== author
  ) {
    fail(`${id}: metadata differs from the Book constant`);
  }
}
// Every legacy paragraph appears in the new corpus, in order, once.
for (const id of legacyIds) {
  const old = legacyContent(id).flatMap(([, paragraphs]) => paragraphs);
  const now = library.contents.get(id).flatMap(([, paragraphs]) => paragraphs);
  if (old.length !== now.length || old.some((p, i) => p !== now[i])) {
    fail(`${id}: paragraphs differ`);
  }
}
// The standalone songs and poems together are the anthologies.
for (const { id } of anthologies) {
  const members = library.aggregates.get(id);
  const joined = members.flatMap((m) => library.contents.get(m));
  if (JSON.stringify(joined) !== JSON.stringify(legacyContent(id))) {
    fail(`${id}: the standalone texts differ from the anthology`);
  }
}
console.log(
  `migrate-legacy-books: ${legacyIds.length} legacy books checked against ${ref}, ` +
    `${failures === 0 ? "OK" : `${failures} failures`}`,
);
process.exit(failures === 0 ? 0 : 1);
