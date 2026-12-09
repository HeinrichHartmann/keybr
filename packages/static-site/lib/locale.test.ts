import { test } from "node:test";
import { equal } from "rich-assert";
import {
  applyLocaleAttributes,
  createPageData,
  initialLocale,
  localeStorageKey,
  storeLocale,
} from "./locale.ts";

function fakeStorage(value: string | null) {
  const map = new Map<string, string>();
  if (value != null) {
    map.set(localeStorageKey, value);
  }
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, v: string) => {
      map.set(key, v);
    },
  };
}

test("stored locale wins", () => {
  equal(initialLocale(fakeStorage("en"), ["de-DE"]), "en");
});

test("browser language is matched", () => {
  equal(initialLocale(fakeStorage(null), ["de-DE", "en"]), "de");
  equal(initialLocale(fakeStorage(null), ["de-AT"]), "de");
  equal(initialLocale(fakeStorage(null), ["xx", "fr", "de"]), "de");
});

test("unsupported browser language falls back to english", () => {
  equal(initialLocale(fakeStorage(null), ["xx-YY"]), "en");
  equal(initialLocale(fakeStorage(null), []), "en");
  equal(initialLocale(null, ["???"]), "en");
  equal(initialLocale(fakeStorage(null), ["fr", "pl"]), "en");
});

test("invalid stored value is ignored", () => {
  equal(initialLocale(fakeStorage("xx"), ["de"]), "de");
  equal(initialLocale(fakeStorage(""), []), "en");
  equal(initialLocale(fakeStorage("ko"), ["de"]), "de");
  equal(initialLocale(fakeStorage("ko"), ["fr"]), "en");
});

test("store locale", () => {
  const storage = fakeStorage(null);
  storeLocale(storage, "de");
  equal(initialLocale(storage, ["en"]), "de");
});

test("page data is anonymous", () => {
  const data = createPageData("de");
  equal(data.locale, "de");
  equal(data.user, null);
  equal(data.settings, null);
  equal(data.publicUser.id, null);
  equal(data.publicUser.name, "Anonym");
});

test("apply locale attributes", () => {
  const element = document.createElement("html");
  applyLocaleAttributes(element, "ar");
  equal(element.getAttribute("lang"), "ar");
  equal(element.getAttribute("dir"), "rtl");
  applyLocaleAttributes(element, "de");
  equal(element.getAttribute("dir"), "ltr");
});
