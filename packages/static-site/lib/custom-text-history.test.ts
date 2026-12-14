import { test } from "node:test";
import { deepEqual } from "rich-assert";
import { historyKey, readHistory } from "./custom-text-history.ts";

test("valid entries are read", () => {
  const storage = new Map<string, string>([
    [
      historyKey,
      JSON.stringify([
        { id: "1", title: "A", text: "Alpha", savedAt: 1 },
        { id: 2, title: "bad" },
      ]),
    ],
  ]);
  deepEqual(readHistory({ getItem: (key) => storage.get(key) ?? null }), [
    { id: "1", title: "A", text: "Alpha", savedAt: 1 },
  ]);
});

test("invalid stored data is ignored", () => {
  deepEqual(readHistory({ getItem: () => "{" }), []);
  deepEqual(readHistory(null), []);
});
