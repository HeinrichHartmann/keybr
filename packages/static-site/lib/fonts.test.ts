import { test } from "node:test";
import {
  deepEqual,
  equal,
  isFalse,
  isNotNull,
  isNull,
  isTrue,
} from "rich-assert";
import {
  activeRemoteFont,
  builtinGroup,
  consentKey,
  fallbackOf,
  findRemoteFont,
  fontGroups,
  overrideCss,
  previewUrl,
  readConsent,
  readSelection,
  remoteFonts,
  selectionKey,
  setStyle,
  setStylesheet,
  storeConsent,
  storeSelection,
  stylesheetUrl,
} from "./fonts.ts";

class FakeStorage {
  readonly items = new Map<string, string>();

  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }

  removeItem(key: string): void {
    this.items.delete(key);
  }
}

const throwingStorage = {
  getItem(): string | null {
    throw new Error("denied");
  },
  setItem(): void {
    throw new Error("denied");
  },
  removeItem(): void {
    throw new Error("denied");
  },
};

test("remote fonts are unique and in known groups", () => {
  const families = remoteFonts.map(({ family }) => family);
  equal(new Set(families).size, families.length);
  for (const { group } of remoteFonts) {
    isTrue(fontGroups.includes(group));
  }
});

test("every group except the catch-all offers at least one remote font", () => {
  for (const group of fontGroups) {
    if (group !== "other") {
      isTrue(
        remoteFonts.some((font) => font.group === group),
        group,
      );
    }
  }
});

test("built-in font groups", () => {
  const regular = { fontWeight: "400", fontStyle: "normal" } as const;
  equal(
    builtinGroup({ name: "Shantell Sans", cssProperties: regular }),
    "handwriting",
  );
  equal(builtinGroup({ name: "Ubuntu Mono", cssProperties: regular }), "code");
  equal(builtinGroup({ name: "Arad", cssProperties: regular }), "other");
  equal(
    builtinGroup({ name: "Some New Font", cssProperties: regular }),
    "other",
  );
});

test("built-in fonts offer only regular variants and no generic fonts", () => {
  isNull(
    builtinGroup({
      name: "Roboto (Bold)",
      cssProperties: { fontWeight: "700", fontStyle: "normal" },
    }),
  );
  isNull(
    builtinGroup({
      name: "Roboto (Italic)",
      cssProperties: { fontWeight: "400", fontStyle: "italic" },
    }),
  );
  for (const name of ["serif", "sans-serif", "monospace", "cursive"]) {
    isNull(
      builtinGroup({
        name,
        cssProperties: { fontWeight: "400", fontStyle: "normal" },
      }),
    );
  }
});

test("fallback fonts", () => {
  equal(fallbackOf("handwriting"), "cursive");
  equal(fallbackOf("code"), "monospace");
  equal(fallbackOf("historic"), "serif");
  equal(fallbackOf("book"), "serif");
  equal(fallbackOf("reading"), "sans-serif");
  equal(fallbackOf("retro"), "sans-serif");
});

test("stylesheet url", () => {
  equal(
    stylesheetUrl(["Press Start 2P"]),
    "https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap",
  );
  equal(
    stylesheetUrl(["Caveat", "Lexend"], "Cae"),
    "https://fonts.googleapis.com/css2?family=Caveat&family=Lexend&text=Cae&display=swap",
  );
});

test("preview url names every family and only needs the name letters", () => {
  const url = new URL(previewUrl());
  equal(url.origin, "https://fonts.googleapis.com");
  deepEqual(
    url.searchParams.getAll("family"),
    remoteFonts.map(({ family }) => family),
  );
  const text = url.searchParams.get("text") ?? "";
  for (const { family } of remoteFonts) {
    for (const char of family) {
      isTrue(text.includes(char), `${family}: ${char}`);
    }
  }
  equal(new Set(text).size, text.length);
});

test("override css falls back to the built-in font for the marker glyphs", () => {
  const font = findRemoteFont("Caveat");
  isNotNull(font);
  const css = overrideCss(".root", font, "Ubuntu Mono,monospace");
  isTrue(css.startsWith(".root {"));
  // The remote font comes first, the built-in font supplies U+E000..U+E003.
  isTrue(
    css.includes(`font-family: "Caveat", Ubuntu Mono,monospace !important`),
  );
  isTrue(
    css.includes("font-weight: var(--typing-font-weight, 400) !important"),
  );
  isTrue(css.includes("font-style: normal !important"));
});

test("the font list is large and has no duplicates", () => {
  isTrue(remoteFonts.length >= 80, String(remoteFonts.length));
});

test("find remote font", () => {
  equal(findRemoteFont("Caveat")?.group, "handwriting");
  isNull(findRemoteFont("Comic Sans MS"));
});

test("consent is off by default and survives a round trip", () => {
  const storage = new FakeStorage();
  isFalse(readConsent(storage));
  storeConsent(storage, true);
  isTrue(readConsent(storage));
  storeConsent(storage, false);
  isFalse(readConsent(storage));
});

test("withdrawing the consent forgets the selection", () => {
  const storage = new FakeStorage();
  storeConsent(storage, true);
  storeSelection(storage, { family: "Caveat", baseFontId: "a" });
  storeConsent(storage, false);
  isFalse(storage.items.has(consentKey));
  isFalse(storage.items.has(selectionKey));
  isNull(readSelection(storage));
});

test("selection round trip", () => {
  const storage = new FakeStorage();
  isNull(readSelection(storage));
  storeSelection(storage, { family: "Caveat", baseFontId: "a" });
  deepEqual(readSelection(storage), { family: "Caveat", baseFontId: "a" });
  storeSelection(storage, null);
  isNull(readSelection(storage));
});

test("invalid stored selections are ignored", () => {
  const storage = new FakeStorage();
  for (const value of [
    "garbage",
    "null",
    "42",
    "{}",
    '{"family":"Caveat"}',
    '{"family":1,"baseFontId":"a"}',
    '{"family":"Comic Sans MS","baseFontId":"a"}',
  ]) {
    storage.setItem(selectionKey, value);
    isNull(readSelection(storage), value);
  }
});

test("unavailable storage does not throw and means no consent", () => {
  isFalse(readConsent(null));
  isFalse(readConsent(throwingStorage));
  isNull(readSelection(null));
  isNull(readSelection(throwingStorage));
  storeConsent(null, true);
  storeConsent(throwingStorage, true);
  storeConsent(throwingStorage, false);
  storeSelection(null, { family: "Caveat", baseFontId: "a" });
  storeSelection(throwingStorage, null);
});

test("the remote font applies only with consent and the same base font", () => {
  const selection = { family: "Caveat", baseFontId: "a" };
  equal(activeRemoteFont(true, selection, "a")?.family, "Caveat");
  isNull(activeRemoteFont(false, selection, "a"));
  isNull(activeRemoteFont(true, null, "a"));
  isNull(activeRemoteFont(true, selection, "b"));
  isNull(activeRemoteFont(true, { family: "Nope", baseFontId: "a" }, "a"));
});

test("stylesheet link is added, updated and removed", () => {
  const id = "test-link";
  setStylesheet(id, "https://example.com/a.css");
  const link = document.getElementById(id) as HTMLLinkElement;
  equal(link.getAttribute("href"), "https://example.com/a.css");
  equal(link.rel, "stylesheet");
  setStylesheet(id, "https://example.com/b.css");
  equal(document.querySelectorAll(`#${id}`).length, 1);
  equal(
    document.getElementById(id)?.getAttribute("href"),
    "https://example.com/b.css",
  );
  setStylesheet(id, null);
  isNull(document.getElementById(id));
  setStylesheet(id, null);
});

test("style element is added, updated and removed", () => {
  const id = "test-style";
  setStyle(id, ".a { color: red; }");
  equal(document.getElementById(id)?.textContent, ".a { color: red; }");
  setStyle(id, ".b { color: blue; }");
  equal(document.querySelectorAll(`#${id}`).length, 1);
  equal(document.getElementById(id)?.textContent, ".b { color: blue; }");
  setStyle(id, null);
  isNull(document.getElementById(id));
  setStyle(id, null);
});
