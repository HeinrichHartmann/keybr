import { afterEach, beforeEach, test } from "node:test";
import { FakeIntlProvider } from "@keybr/intl";
import { KeyboardOptions, keyboardProps, Language } from "@keybr/keyboard";
import { FakeSettingsContext, Settings, useSettings } from "@keybr/settings";
import { Font, textDisplayProps } from "@keybr/textinput";
import { render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { equal, isNotNull, isNull, isTrue } from "rich-assert";
import { FontMenu, useTypingFont } from "./FontMenu.tsx";
import { consentKey, selectionKey } from "./fonts.ts";

let currentSettings: Settings;
let closed: number;

function Harness() {
  currentSettings = useSettings().settings;
  const state = useTypingFont();
  return (
    <FontMenu
      state={state}
      onClose={() => {
        closed += 1;
      }}
    />
  );
}

function renderMenu(settings = new Settings()) {
  return render(
    <FakeIntlProvider>
      <FakeSettingsContext initialSettings={settings}>
        <Harness />
      </FakeSettingsContext>
    </FakeIntlProvider>,
  );
}

function reset() {
  localStorage.clear();
  for (const id of [
    "static-site-typing-font",
    "static-site-typing-font-css",
    "static-site-font-preview-css",
  ]) {
    document.getElementById(id)?.remove();
  }
  closed = 0;
}

beforeEach(reset);
afterEach(reset);

const googleLinks = () =>
  [...document.head.querySelectorAll("link")].filter((link) =>
    link.getAttribute("href")?.startsWith("https://fonts.googleapis.com/"),
  );

test("without consent only built-in fonts are offered and nothing is loaded", () => {
  const r = renderMenu();

  isNotNull(r.queryByText("Load more fonts"));
  isNotNull(r.queryByText(/sends your IP address to Google/));
  isNotNull(r.queryByText("Ubuntu Mono"));
  isNull(r.queryByText("Caveat"));
  isNull(r.queryByText("Stop loading fonts from Google"));
  equal(googleLinks().length, 0);

  r.unmount();
});

test("the built-in fonts are grouped and offer no variants or generic fonts", () => {
  const r = renderMenu();

  isNotNull(r.queryByText("Code & typewriter"));
  isNotNull(r.queryByText("Easy to read"));
  isNull(r.queryByText("Roboto (Bold)"));
  isNull(r.queryByText("monospace"));

  r.unmount();
});

test("allowing loads the preview stylesheet and offers the google fonts", async () => {
  const r = renderMenu();

  await userEvent.click(r.getByText("Load more fonts"));

  equal(localStorage.getItem(consentKey), "yes");
  isNotNull(r.queryByText("Caveat"));
  isNotNull(r.queryByText("Press Start 2P"));
  isNull(r.queryByText("Load more fonts"));
  isNotNull(r.queryByText("Stop loading fonts from Google"));
  equal(googleLinks().length, 1);

  r.unmount();
});

test("selecting a google font applies it to the typing text", async () => {
  const r = renderMenu();
  await userEvent.click(r.getByText("Load more fonts"));

  await userEvent.click(r.getByText("Caveat"));

  equal(closed, 1);
  isTrue(
    JSON.parse(localStorage.getItem(selectionKey) ?? "null").family ===
      "Caveat",
  );
  const style = document.getElementById("static-site-typing-font");
  isNotNull(style);
  // The built-in font follows the remote font, it has the whitespace glyphs.
  isTrue(
    style.textContent?.includes(
      `font-family: "Caveat", ${currentFontFamily()} !important`,
    ),
  );
  isNotNull(document.getElementById("static-site-typing-font-css"));
  // The typing font setting itself is untouched.
  equal(
    currentSettings.get(textDisplayProps.font),
    new Settings().get(textDisplayProps.font),
  );

  r.unmount();
});

test("selecting a built-in font replaces the google font", async () => {
  const r = renderMenu();
  await userEvent.click(r.getByText("Load more fonts"));
  await userEvent.click(r.getByText("Caveat"));

  await userEvent.click(r.getByText("Spectral"));

  equal(closed, 2);
  isNull(localStorage.getItem(selectionKey));
  isNull(document.getElementById("static-site-typing-font"));
  isNull(document.getElementById("static-site-typing-font-css"));
  equal(currentSettings.get(textDisplayProps.font).name, "Spectral");

  r.unmount();
});

test("withdrawing the consent removes everything again", async () => {
  const r = renderMenu();
  await userEvent.click(r.getByText("Load more fonts"));
  await userEvent.click(r.getByText("Caveat"));

  await userEvent.click(r.getByText("Stop loading fonts from Google"));

  isNull(localStorage.getItem(consentKey));
  isNull(localStorage.getItem(selectionKey));
  equal(googleLinks().length, 0);
  isNull(document.getElementById("static-site-typing-font"));
  isNull(r.queryByText("Caveat"));
  isNotNull(r.queryByText("Load more fonts"));

  r.unmount();
});

function currentFontFamily() {
  const settings = new Settings();
  const fonts = Font.select(KeyboardOptions.from(settings).language);
  return String(
    Font.find(fonts, settings.get(textDisplayProps.font)).cssProperties
      .fontFamily,
  );
}

function currentFontId() {
  const settings = new Settings();
  const fonts = Font.select(KeyboardOptions.from(settings).language);
  return Font.find(fonts, settings.get(textDisplayProps.font)).id;
}

test("a stored consent and selection apply on load", () => {
  localStorage.setItem(consentKey, "yes");
  localStorage.setItem(
    selectionKey,
    JSON.stringify({ family: "Lexend", baseFontId: currentFontId() }),
  );

  const r = renderMenu();

  isTrue(
    document
      .getElementById("static-site-typing-font")
      ?.textContent?.includes(
        `font-family: "Lexend", ${currentFontFamily()} !important`,
      ),
  );
  isNotNull(document.getElementById("static-site-typing-font-css"));

  r.unmount();
});

test("a stored selection is ignored once the typing font has changed", () => {
  localStorage.setItem(consentKey, "yes");
  localStorage.setItem(
    selectionKey,
    JSON.stringify({ family: "Lexend", baseFontId: "some-other-font" }),
  );

  const r = renderMenu();

  isNull(document.getElementById("static-site-typing-font"));
  isNull(document.getElementById("static-site-typing-font-css"));

  r.unmount();
});

test("a stored selection without consent is ignored", () => {
  localStorage.setItem(
    selectionKey,
    JSON.stringify({ family: "Lexend", baseFontId: currentFontId() }),
  );

  const r = renderMenu();

  isNull(document.getElementById("static-site-typing-font"));
  equal(googleLinks().length, 0);

  r.unmount();
});

test("google fonts are not offered for a non-latin typing language", () => {
  localStorage.setItem(consentKey, "yes");
  const r = renderMenu(new Settings().set(keyboardProps.language, Language.RU));

  isNull(r.queryByText("Caveat"));
  isNull(r.queryByText("Load more fonts"));
  isNull(r.queryByText("Stop loading fonts from Google"));
  equal(googleLinks().length, 0);

  r.unmount();
});
