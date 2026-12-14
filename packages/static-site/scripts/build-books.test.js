import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { generate, staleFiles } from "./build-books.js";
import {
  buildLibrary,
  chapterIds,
  lintLongMarker,
  lintText,
  loadTexts,
  parseText,
  renderJson,
  renderText,
  slugify,
  textsDir,
} from "./texts.js";

const front = `---
id: de-test
title: "Ein Test: mit Doppelpunkt"
language: de
author: Jemand
collection: poetry/test
---
`;

test("a text has front matter, chapters and paragraphs", () => {
  const { meta, chapters } = parseText(
    `${front}
# Erstes

Eins,
zwei.

Drei.
# Zweites {#zwei}

Vier.
`,
  );
  assert.equal(meta.title, "Ein Test: mit Doppelpunkt");
  assert.deepEqual(chapters, [
    { title: "Erstes", id: null, paragraphs: ["Eins,\nzwei.", "Drei."] },
    { title: "Zweites", id: "zwei", paragraphs: ["Vier."] },
  ]);
});

test("the front matter is real YAML", () => {
  const { meta } = parseText(
    `---
id: de-yaml
title: >-
  Folded
  title
language: de
author: 'Quote''s'
collection: a/b
hidden: true
includes: [de-a, de-b]
---
`,
  );
  assert.equal(meta.title, "Folded title");
  assert.equal(meta.author, "Quote's");
  assert.equal(meta.hidden, true);
  assert.deepEqual(meta.includes, ["de-a", "de-b"]);
});

test("the lint pass warns about paragraphs that do not fit the box", () => {
  const stanza = (n, width = 10) =>
    Array.from({ length: n }, () => "x".repeat(width)).join("\n");
  const poem = parseText(
    front + `\n# Poem\n\n${stanza(10)}\n\n${stanza(11)}\n\n${stanza(2, 81)}\n`,
  );
  assert.deepEqual(lintText(poem), [
    'de-test: 2 paragraphs do not fit 10 lines of 80 characters (up to 11 lines, a line of 81 characters), first in "Poem" paragraph 2',
  ]);
  // Prose is wrapped at word boundaries: ten words of 79 fill ten lines.
  const words = (n) =>
    Array.from({ length: n }, () => "x".repeat(79)).join(" ");
  const prose = parseText(
    front.replace("poetry/test", "fiction") +
      `\n# Chapter\n\n${words(10)}\n\n${words(11)}\n`,
  );
  assert.deepEqual(lintText(prose), [
    'de-test: 1 paragraph does not fit 10 lines of 80 characters (up to 11 lines), first in "Chapter" paragraph 2',
  ]);
  // The verse reference is not part of the typed line.
  const verses = parseText(
    front.replace(
      "collection: poetry/test",
      "collection: bible/test\nlineBreaks: preserve\nnumberedVerses: true",
    ) + `\n# Chapter\n\n12. ${"x".repeat(80)}\n`,
  );
  assert.deepEqual(lintText(verses), []);
});

test("a lint marker accepts the next paragraph as long", () => {
  const source =
    front + `\n# Poem\n\n${lintLongMarker}\n${"x\n".repeat(11)}\nshort\n`;
  const text = parseText(source);
  assert.deepEqual(text.chapters[0].long, [0]);
  assert.deepEqual(text.chapters[0].paragraphs[1], "short");
  assert.deepEqual(lintText(text), []);
  assert.equal(renderText(text.meta, text.chapters), source);
  assert.deepEqual(parseText(renderText(text.meta, text.chapters)), text);
  for (const body of [
    `\n# Poem\n\n${lintLongMarker}\n`,
    `\n# Poem\n\n${lintLongMarker}\n\n# Next\n\ntext\n`,
    `\n# Poem\n\n${lintLongMarker}\n${lintLongMarker}\ntext\n`,
    `\n# Poem\n\n<!-- note -->\ntext\n`,
  ]) {
    assert.throws(() => parseText(front + body), /comment|without a paragraph/);
  }
});

test("the text can preserve or flow source lines independently of its collection", () => {
  const body = "\n# Chapter\n\nFirst line\nSecond line\n";
  for (const [collection, policy, separator] of [
    ["wisdom", "preserve", "\n"],
    ["poetry/test", "flow", " "],
  ]) {
    const source = front.replace(
      "collection: poetry/test",
      `collection: ${collection}\nlineBreaks: ${policy}`,
    );
    const text = parseText(source + body);
    assert.deepEqual(text.chapters[0].paragraphs, [
      `First line${separator}Second line`,
    ]);
    assert.deepEqual(parseText(renderText(text.meta, text.chapters)), text);
  }
});

test("a malformed text is rejected", () => {
  const body = "\n# A\n\nText.\n";
  assert.throws(() => parseText("# A\n\nText.\n"), /missing YAML front matter/);
  assert.throws(
    () => parseText(`---\nid: [\n---\n${body}`),
    /invalid front matter/,
  );
  assert.throws(
    () => parseText(front.replace("author: Jemand\n", "") + body),
    /missing front matter key "author"/,
  );
  assert.throws(
    () => parseText(front.replace("---\n", "---\nfoo: 1\n") + body),
    /unknown front matter key "foo"/,
  );
  assert.throws(
    () => parseText(front.replace("de-test", "en-test") + body),
    /must start with "de-"/,
  );
  assert.throws(
    () => parseText(front.replace("poetry/test", "Poetry//Test") + body),
    /invalid collection/,
  );
  assert.throws(() => parseText(front + "\nText.\n"), /before the first/);
  assert.throws(() => parseText(front), /no chapters/);
  assert.throws(() => parseText(front + "\n# A\n"), /chapter "A" is empty/);
  assert.throws(
    () => parseText(front + "\n## A\n\nText.\n"),
    /invalid heading/,
  );
  assert.throws(() => parseText(front + "\n#A\n\nText.\n"), /invalid heading/);
});

test("a paragraph that starts with # is escaped", () => {
  const chapters = [
    {
      title: "A",
      id: null,
      paragraphs: ["#hash", "\\backslash", ["Eins", "zwei"]],
    },
  ];
  const source = renderText(parseText(front + "\n# A\n\nx\n").meta, chapters);
  assert.match(source, /\n\\#hash\n/);
  assert.deepEqual(parseText(source).chapters[0].paragraphs, [
    "#hash",
    "\\backslash",
    "Eins\nzwei",
  ]);
});

test("flowing prose round-trips explicit breaks", () => {
  const parsed = parseText(
    front.replace("poetry/test", "fiction") + "\n# A\n\nOne\nline \nTwo.\n",
  );
  assert.deepEqual(parsed.chapters[0].paragraphs, ["One line\nTwo."]);
  assert.deepEqual(parseText(renderText(parsed.meta, parsed.chapters)), parsed);
});

test("unrenderable text is refused", () => {
  const { meta } = parseText(
    front.replace("poetry/test", "fiction") + "\n# A\n\nx\n",
  );
  for (const paragraph of [" a", "a\n\nb", ""]) {
    assert.throws(
      () => renderText(meta, [{ title: "A", paragraphs: [paragraph] }]),
      /cannot render/,
    );
  }
});

test("chapter ids are stable slugs of the titles", () => {
  assert.equal(slugify("Der Thränenpfuhl"), "der-thranenpfuhl");
  assert.equal(slugify("Über allen Gipfeln"), "uber-allen-gipfeln");
  assert.equal(slugify("Straße"), "strasse");
  assert.equal(slugify("上"), "");
  const chapter = (title, id = null) => ({ title, id });
  assert.deepEqual(
    chapterIds([
      chapter("Eins"),
      chapter("Eins"),
      chapter("Eins", "eins-2"),
      chapter("上"),
      chapter("Zwei", "frei"),
      chapter("Eins"),
    ]),
    ["eins", "eins-3", "eins-2", "chapter-4", "frei", "eins-4"],
  );
  assert.throws(
    () => chapterIds([chapter("A", "x"), chapter("B", "x")]),
    /duplicate explicit/,
  );
});

function withTexts(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), "texts-"));
  for (const [name, content] of Object.entries(files)) {
    if (name.endsWith("/")) {
      mkdirSync(join(dir, name));
    } else {
      writeFileSync(join(dir, name), content);
    }
  }
  return fn(dir);
}

const fixture = (
  id,
  collection,
  text = "# A\n\nEins.\n\nZwei.\n\n# B\n\nDrei.\n",
) =>
  front.replace("de-test", id).replace("poetry/test", collection) + `\n${text}`;

test("the texts directory is flat and consistent", () => {
  assert.throws(() => withTexts({ "sub/": "" }, loadTexts), /must be flat/);
  assert.throws(
    () => withTexts({ "de-a.txt": "x" }, loadTexts),
    /only .md files/,
  );
  assert.throws(
    () => withTexts({ "x.md": fixture("de-a", "c") }, loadTexts),
    /file name must be "de-a.md"/,
  );
  assert.throws(
    () =>
      withTexts(
        {
          "de-a.md": fixture("de-a", "c"),
          "de-all.md": `---\nid: de-all\ntitle: T\nlanguage: de\nauthor: A\ncollection: c\nincludes: [de-a, de-b]\n---\n`,
        },
        loadTexts,
      ),
    /invalid id "de-b"/,
  );
  const texts = withTexts({ "de-a.md": fixture("de-a", "c") }, loadTexts);
  assert.equal(texts.length, 1);
});

function withAssets(ids, fn) {
  const dir = mkdtempSync(join(tmpdir(), "assets-"));
  for (const id of ids) {
    writeFileSync(join(dir, `cover-image-${id}.jpg`), "");
  }
  return fn(dir);
}

test("the library entries have chapters with paragraph offsets", () => {
  const texts = withTexts(
    {
      "de-a.md": fixture("de-a", "x/y"),
      "de-b.md": fixture("de-b", "x/y", "# C\n\nVier.\n\n# D\n\nFünf.\n"),
      "de-ab.md": `---\nid: de-ab\ntitle: Alles\nlanguage: de\nauthor: A\ncollection: x/y\nhidden: true\nincludes: [de-a, de-b]\n---\n`,
    },
    loadTexts,
  );
  const { entries, contents, covers, aggregates } = withAssets(
    ["de-a", "de-b", "de-ab"],
    (assets) => buildLibrary(texts, { assets }),
  );
  assert.deepEqual(
    entries.map(({ id }) => id),
    ["de-a", "de-ab", "de-b"],
  );
  const ab = entries.find(({ id }) => id === "de-ab");
  assert.equal(ab.hidden, true);
  assert.deepEqual(ab.chapters, [
    { id: "a", title: "A", paragraphIndex: 0 },
    { id: "b", title: "B", paragraphIndex: 2 },
    { id: "c", title: "C", paragraphIndex: 3 },
    { id: "d", title: "D", paragraphIndex: 4 },
  ]);
  assert.equal(entries.find(({ id }) => id === "de-a").hidden, undefined);
  assert.deepEqual(contents.get("de-ab"), [
    ...contents.get("de-a"),
    ...contents.get("de-b"),
  ]);
  assert.deepEqual(aggregates.get("de-ab"), ["de-a", "de-b"]);
  assert.equal(covers.get("de-a"), "de-a");
});

test("a book needs a cover of its own or of another book", () => {
  const texts = withTexts({ "de-a.md": fixture("de-a", "c") }, loadTexts);
  assert.throws(
    () => withAssets([], (assets) => buildLibrary(texts, { assets })),
    /missing .*cover-image-de-a\.jpg/,
  );
  const shared = withTexts(
    {
      "de-a.md": fixture("de-a", "c"),
      "de-b.md": fixture("de-b", "c").replace(
        "---\n\n",
        "cover: de-a\n---\n\n",
      ),
    },
    loadTexts,
  );
  const { covers } = withAssets(["de-a"], (assets) =>
    buildLibrary(shared, { assets }),
  );
  assert.equal(covers.get("de-b"), "de-a");
});

test("sources survive rendering and parsing", () => {
  for (const { meta, chapters } of loadTexts()) {
    const again = parseText(renderText(meta, chapters));
    assert.deepEqual(again.meta, meta, meta.id);
    assert.deepEqual(again.chapters, chapters, meta.id);
  }
});

test("Psalm practice starts with the verse, not its superscription", () => {
  const { contents, entries } = buildLibrary(loadTexts());
  const german = contents.get("de-psalms");
  assert.match(german[100][1][0], /^Von Gnade und Recht/);
  assert.match(german[103][1][0], /^Lobe den HERRN, meine Seele!/);
  assert.match(
    contents.get("en-psalms")[2][1][0],
    /^Yahweh, how my adversaries/,
  );
  const latin = entries.find(({ id }) => id === "la-psalms");
  assert.equal(latin.verseRefs[latin.chapters[2].paragraphIndex], "2");
  assert.match(
    contents.get("la-psalms")[2][1][0],
    /^Domine, quid multiplicati/,
  );
});

test("the corpus is consistent", () => {
  const texts = loadTexts();
  const { entries, contents, aggregates } = buildLibrary(texts);
  const collections = new Set(entries.map(({ collection }) => collection));
  for (const collection of [
    "fiction",
    "poetry",
    "songs/christmas",
    "bible/new-testament",
    "wisdom",
  ]) {
    assert.ok(collections.has(collection), collection);
  }
  for (const entry of entries) {
    const content = contents.get(entry.id);
    assert.equal(entry.chapters.length, content.length, entry.id);
    assert.equal(
      new Set(entry.chapters.map(({ id }) => id)).size,
      entry.chapters.length,
      entry.id,
    );
    let offset = 0;
    for (const [index, [title, paragraphs]] of content.entries()) {
      assert.deepEqual(
        entry.chapters[index],
        {
          id: entry.chapters[index].id,
          title,
          paragraphIndex: offset,
        },
        entry.id,
      );
      assert.match(entry.chapters[index].id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
      assert.ok(paragraphs.length > 0, entry.id);
      offset += paragraphs.length;
    }
    // Only the anthologies kept for old ids are hidden.
    assert.equal(entry.hidden === true, aggregates.has(entry.id), entry.id);
  }
});

test("the standalone songs and poems are the legacy anthologies", () => {
  const { entries, contents, aggregates } = buildLibrary(loadTexts());
  for (const [id, count, collection] of [
    ["de-weihnachtslieder", 5, "songs/christmas"],
    ["de-goethe-gedichte", 11, "poetry"],
  ]) {
    const members = aggregates.get(id);
    assert.equal(members.length, count);
    for (const member of members) {
      const entry = entries.find((entry) => entry.id === member);
      assert.equal(entry.collection, collection);
      assert.equal(entry.chapters.length, 1);
      assert.equal(entry.hidden, undefined);
    }
    assert.deepEqual(
      contents.get(id),
      members.flatMap((member) => contents.get(member)),
    );
  }
});

test("the Dhammapada keeps chapter and verse references outside the typing text", () => {
  const { entries, contents } = buildLibrary(loadTexts());
  const { chapters, verseRefs } = entries.find(
    ({ id }) => id === "en-dhammapada",
  );
  const passages = contents.get("en-dhammapada").flatMap(([, texts]) => texts);
  assert.equal(chapters.length, 26);
  assert.equal(verseRefs.length, passages.length);
  assert.equal(verseRefs[chapters[1].paragraphIndex], "21");
  assert.deepEqual(verseRefs.slice(56, 59), ["57", "58-59", "60"]);
  assert.equal(verseRefs.at(-1), "423");
  assert.ok(passages.every((text) => !/^\d/.test(text)));
});

test("the committed generated files are up to date with the texts", async () => {
  const { files } = await generate();
  for (const [path, text] of files) {
    assert.equal(
      readFileSync(path, "utf-8"),
      text,
      `run: npm run build-books -w @keybr/static-site (${path})`,
    );
  }
  assert.deepEqual(staleFiles(files), []);
});

test("data files are the pretty printed contents", () => {
  assert.equal(
    renderJson([["A", ["x"]]]),
    '[\n  [\n    "A",\n    [\n      "x"\n    ]\n  ]\n]',
  );
});
