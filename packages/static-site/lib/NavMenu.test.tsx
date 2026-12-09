import { test } from "node:test";
import { FakeIntlProvider } from "@keybr/intl";
import { PageDataContext } from "@keybr/pages-shared";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { equal, isNotNull, isNull } from "rich-assert";
import { createPageData } from "./locale.ts";
import { LocaleControlContext } from "./LocaleContext.tsx";
import { NavMenu } from "./NavMenu.tsx";

const buildInfo = {
  repositoryUrl: "https://example.com/repo/",
  commit: "abc123",
};

function renderMenu(locale: string, available = ["en", "de", "pl"]) {
  return render(
    <PageDataContext.Provider value={createPageData(locale)}>
      <LocaleControlContext.Provider value={{ available, setLocale: () => {} }}>
        <FakeIntlProvider>
          <MemoryRouter>
            <NavMenu buildInfo={buildInfo} />
          </MemoryRouter>
        </FakeIntlProvider>
      </LocaleControlContext.Provider>
    </PageDataContext.Provider>,
  );
}

test("offers the expected entries", () => {
  const r = renderMenu("en");

  isNotNull(r.queryByText("Practice"));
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

test("language selector lists all languages", () => {
  const r = renderMenu("en");

  const select = r.getByLabelText("Language") as HTMLSelectElement;
  equal(select.options.length, 3);
  isNotNull(r.queryByText("Deutsch"));
  isNotNull(r.queryByText("Polski"));

  r.unmount();
});

test("language selector hidden with a single language", () => {
  const r = renderMenu("en", ["en"]);

  equal(r.queryByLabelText("Language"), null);

  r.unmount();
});
