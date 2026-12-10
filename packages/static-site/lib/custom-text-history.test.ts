import { test } from "node:test";
import { deepEqual, equal, isFalse, isTrue } from "rich-assert";
import {
  addToHistory,
  historyKey,
  readHistory,
  removeFromHistory,
} from "./custom-text-history.ts";

function fake() {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}

test("history round trip, newest first, no duplicates", () => {
  const storage = fake();
  isTrue(addToHistory(storage, "# One\nabc", 1).saved);
  addToHistory(storage, "two", 2);
  addToHistory(storage, "# One\nabc", 3);
  deepEqual(
    readHistory(storage).map(({ title, savedAt }) => [title, savedAt]),
    [
      ["One", 3],
      ["two", 2],
    ],
  );
});

test("remove", () => {
  const storage = fake();
  addToHistory(storage, "one", 1);
  addToHistory(storage, "two", 2);
  const entries = removeFromHistory(storage, "1");
  deepEqual(
    entries.map(({ text }) => text),
    ["two"],
  );
  deepEqual(
    readHistory(storage).map(({ text }) => text),
    ["two"],
  );
});

test("invalid stored data is ignored", () => {
  const storage = fake();
  for (const value of ["garbage", "{}", "[1,null,{}]"]) {
    storage.items.set(historyKey, value);
    equal(readHistory(storage).length, 0);
  }
});

test("storage failure is reported", () => {
  const broken = {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => {
      throw new Error("full");
    },
  };
  isFalse(addToHistory(broken, "x").saved);
  isFalse(addToHistory(null, "x").saved);
  equal(readHistory(broken).length, 0);
});
