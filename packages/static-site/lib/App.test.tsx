import { test } from "node:test";
import { render, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { equal, isNotNull } from "rich-assert";
import { App } from "./App.tsx";
import { localeStorageKey } from "./locale.ts";

const buildInfo = { repositoryUrl: "https://example.com/repo", commit: "abc" };

const pages = {
  practice: () => <div>practice-page</div>,
  profile: () => <div>profile-page</div>,
  typingTest: () => <div>typing-test-page</div>,
  help: () => <div>help-page</div>,
  layouts: () => <div>layouts-page</div>,
};

test.beforeEach(() => {
  window.matchMedia = (query) => {
    return new (class extends EventTarget {
      matches = false;
      media = query;
    })() as MediaQueryList;
  };
  localStorage.clear();
});

test.afterEach(() => {
  window.location.hash = "";
});

test("excluded fragments show the practice page", async () => {
  for (const hash of ["#/account", "#/multiplayer", "#/nonsense"]) {
    window.location.hash = hash;
    const r = render(
      <App pages={pages} buildInfo={buildInfo} initial={() => "en"} />,
    );
    await waitFor(() => isNotNull(r.queryByText("practice-page")));
    r.unmount();
  }
});

test("fragment selects the page", async () => {
  window.location.hash = "#/help";
  const r = render(
    <App pages={pages} buildInfo={buildInfo} initial={() => "en"} />,
  );
  await waitFor(() => isNotNull(r.queryByText("help-page")));
  r.unmount();
});

test("switching the locale changes shell texts and keeps settings", async () => {
  window.location.hash = "#/";
  localStorage.setItem("settings", '{"marker":1}');
  const r = render(
    <App pages={pages} buildInfo={buildInfo} initial={() => "en"} />,
  );
  await waitFor(() => isNotNull(r.queryByText("Source code")));
  const settingsBefore = localStorage.getItem("settings");

  await userEvent.selectOptions(r.getByLabelText("Language"), "de");

  await waitFor(() => isNotNull(r.queryByText("Quellcode")));
  equal(localStorage.getItem(localeStorageKey), "de");
  equal(localStorage.getItem("settings"), settingsBefore);
  equal(document.documentElement.getAttribute("lang"), "de");
  isNotNull(r.queryByText("practice-page"));

  r.unmount();
});
