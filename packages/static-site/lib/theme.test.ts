import { test } from "node:test";
import { equal } from "rich-assert";
import { applyThemeAttributes } from "./theme.ts";

test("apply color from cookie, interface font is always the default", () => {
  const element = document.createElement("html");
  applyThemeAttributes(
    element,
    "prefs=%7B%22color%22%3A%22dark%22%2C%22font%22%3A%22spectral%22%7D",
  );
  equal(element.getAttribute("data-color"), "dark");
  equal(element.getAttribute("data-font"), "open-sans");
});

test("defaults for missing or invalid cookie", () => {
  const a = document.createElement("html");
  applyThemeAttributes(a, "");
  const b = document.createElement("html");
  applyThemeAttributes(b, "prefs=%%%garbage%%%");
  equal(a.getAttribute("data-color"), b.getAttribute("data-color"));
  equal(a.getAttribute("data-font"), b.getAttribute("data-font"));
  equal(a.hasAttribute("data-color"), true);
});
