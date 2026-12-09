import { test } from "node:test";
import { equal } from "rich-assert";
import { getShellStrings } from "./strings.ts";

test("english", () => {
  equal(getShellStrings("en").sourceCode, "Source code");
  equal(
    getShellStrings("en").modification,
    "Modified version of keybr.com · AGPL-3.0",
  );
});

test("german", () => {
  equal(getShellStrings("de").sourceCode, "Quellcode");
  equal(getShellStrings("de").language, "Sprache");
});

test("fallback to english", () => {
  equal(getShellStrings("pl"), getShellStrings("en"));
  equal(getShellStrings("zh-hans").anonymous, "Anonymous");
});
