import { test } from "node:test";
import { FakeIntlProvider } from "@keybr/intl";
import { keyboardProps, Language, Layout } from "@keybr/keyboard";
import { PageDataContext } from "@keybr/pages-shared";
import {
  FakeSettingsContext,
  type Settings,
  useSettings,
} from "@keybr/settings";
import { render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { equal, isNotNull, isNull } from "rich-assert";
import { typingTestProps } from "./language-setups.ts";
import { createPageData } from "./locale.ts";
import { LocaleControlContext } from "./LocaleContext.tsx";
import { NavMenu } from "./NavMenu.tsx";

const buildInfo = {
  repositoryUrl: "https://example.com/repo/",
  commit: "abc123",
};

let currentSettings: Settings;
let chosenLocales: string[];

function SettingsProbe() {
  currentSettings = useSettings().settings;
  return null;
}

function renderMenu(locale: string, available = ["en", "de"]) {
  chosenLocales = [];
  return render(
    <PageDataContext.Provider value={createPageData(locale)}>
      <LocaleControlContext.Provider
        value={{
          available,
          setLocale: (id) => {
            chosenLocales.push(id);
          },
        }}
      >
        <FakeIntlProvider>
          <FakeSettingsContext>
            <SettingsProbe />
            <MemoryRouter>
              <NavMenu buildInfo={buildInfo} />
            </MemoryRouter>
          </FakeSettingsContext>
        </FakeIntlProvider>
      </LocaleControlContext.Provider>
    </PageDataContext.Provider>,
  );
}

test("offers the expected entries", () => {
  const r = renderMenu("en");

  isNotNull(r.queryByText("Guided lessons"));
  isNotNull(r.queryByText("Library"));
  isNotNull(r.queryByText("Common words"));
  isNotNull(r.queryByText("Profile"));
  isNotNull(r.queryByText("Typing Test"));
  isNotNull(r.queryByText("Help"));
  isNotNull(r.queryByText("Layouts"));

  r.unmount();
});

test("excludes server features", () => {
  const r = renderMenu("en");

  isNull(r.queryByText("Account"));
  isNull(r.queryByText("Sign-In"));
  isNull(r.queryByText("High Scores"));
  isNull(r.queryByText("Multiplayer"));
  isNull(r.queryByText("Remove Ads"));
  equal(r.container.querySelector('a[href="/account"]'), null);

  r.unmount();
});

test("source link points to the injected commit", () => {
  const r = renderMenu("en");

  const link = r.getByText("Source code") as HTMLAnchorElement;
  equal(link.getAttribute("href"), "https://example.com/repo/tree/abc123");
  isNotNull(r.queryByText("Modified version of keybr.com · AGPL-3.0"));

  r.unmount();
});

test("german shell texts", () => {
  const r = renderMenu("de");

  isNotNull(r.queryByText("Quellcode"));
  isNotNull(r.queryByText("Geänderte Version von keybr.com · AGPL-3.0"));
  isNull(r.queryByText("Source code"));

  r.unmount();
});

test("language selector offers exactly english and german", () => {
  const r = renderMenu("en");

  const select = r.getByLabelText("Language") as HTMLSelectElement;
  equal(select.options.length, 2);
  equal(select.options[0].textContent, "English");
  equal(select.options[1].textContent, "Deutsch");

  r.unmount();
});

test("selecting german switches settings and locale", async () => {
  const r = renderMenu("en");

  await userEvent.selectOptions(r.getByLabelText("Language"), "de");

  equal(currentSettings.get(keyboardProps.language), Language.DE);
  equal(currentSettings.get(keyboardProps.layout), Layout.DE_DE);
  equal(currentSettings.get(typingTestProps.language), Language.DE);
  equal(chosenLocales.join(), "de");

  r.unmount();
});

test("language selector hidden with a single language", () => {
  const r = renderMenu("en", ["en"]);

  equal(r.queryByLabelText("Language"), null);

  r.unmount();
});
