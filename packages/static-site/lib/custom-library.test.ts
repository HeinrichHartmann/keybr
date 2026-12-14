import { test } from "node:test";
import { deepEqual, equal, isNull } from "rich-assert";
import {
  addText,
  deleteText,
  getText,
  listTexts,
  migrateHistory,
  positionKey,
  readFrontMatter,
  updateText,
} from "./custom-library.ts";
import { historyKey } from "./custom-text-history.ts";

test.beforeEach(async () => {
  localStorage.clear();
  await new Promise((resolve) => {
    const request = indexedDB.deleteDatabase("static-site-custom");
    request.onsuccess = request.onerror = request.onblocked = resolve;
  });
});

test("texts are added, listed newest first, updated and deleted", async () => {
  const a = await addText({ title: "A", source: "Alpha", origin: null }, 1);
  const b = await addText(
    { title: "  ", source: "Beta", origin: "https://x" },
    2,
  );
  deepEqual(
    (await listTexts()).map(({ title }) => title),
    ["Untitled", "A"],
  );
  await updateText({ ...b, source: "Beta 2" });
  equal((await getText(b.id))?.source, "Beta 2");
  localStorage.setItem(positionKey(a.id), "3");
  await deleteText(a.id);
  isNull(await getText(a.id));
  isNull(localStorage.getItem(positionKey(a.id)));
  equal((await listTexts()).length, 1);
});

test("past texts move to the shelf once", async () => {
  localStorage.setItem(
    historyKey,
    JSON.stringify([
      { id: "2", title: "New", text: "Two", savedAt: 20 },
      { id: "1", title: "Old", text: "One", savedAt: 10 },
    ]),
  );
  equal(await migrateHistory(localStorage), 2);
  isNull(localStorage.getItem(historyKey));
  equal(await migrateHistory(localStorage), 0);
  deepEqual(
    (await listTexts()).map(({ title, source }) => [title, source]),
    [
      ["New", "Two"],
      ["Old", "One"],
    ],
  );
});

test("front matter sets the title and is not part of the text", () => {
  deepEqual(readFrontMatter("---\ntitle: Rain\nauthor: R. L. S.\n---\nBody"), {
    title: "Rain",
    body: "Body",
  });
  deepEqual(readFrontMatter("No front matter"), {
    title: null,
    body: "No front matter",
  });
  deepEqual(readFrontMatter("﻿---\r\ntitle: 'Q'\r\n---\r\nB"), {
    title: "Q",
    body: "B",
  });
});
