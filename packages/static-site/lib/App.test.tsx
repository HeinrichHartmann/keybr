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

test("switching the language changes shell texts and applies the setup", async () => {
  window.location.hash = "#/";
  localStorage.setItem("settings", '{"marker":1}');
  localStorage.setItem(localeStorageKey, "en");
  const r = render(
    <App pages={pages} buildInfo={buildInfo} initial={() => "en"} />,
  );
  await waitFor(() => isNotNull(r.queryByText("Source code")));

  await userEvent.selectOptions(r.getByLabelText("Language"), "de");

  await waitFor(() => isNotNull(r.queryByText("Quellcode")));
  equal(localStorage.getItem(localeStorageKey), "de");
  await waitFor(() => {
    const settings = JSON.parse(localStorage.getItem("settings") ?? "{}");
    equal(settings.marker, 1);
    equal(settings["keyboard.layout"], "de-de");
  });
  equal(document.documentElement.getAttribute("lang"), "de");
  isNotNull(r.queryByText("practice-page"));

  r.unmount();
});

test("first visit applies the setup of the browser language", async () => {
  window.location.hash = "#/";
  const r = render(
    <App pages={pages} buildInfo={buildInfo} initial={() => "de"} />,
  );

  await waitFor(() => equal(localStorage.getItem(localeStorageKey), "de"));
  await waitFor(() => {
    const settings = JSON.parse(localStorage.getItem("settings") ?? "{}");
    equal(settings["keyboard.language"], "de");
    equal(settings["keyboard.layout"], "de-de");
    equal(settings["typingTest.textSource.language"], "de");
  });

  r.unmount();
});

test("a stored choice leaves the settings unchanged", async () => {
  window.location.hash = "#/";
  localStorage.setItem("settings", '{"marker":1}');
  localStorage.setItem(localeStorageKey, "de");
  const r = render(
    <App pages={pages} buildInfo={buildInfo} initial={() => "de"} />,
  );

  await waitFor(() => isNotNull(r.queryByText("Quellcode")));
  await new Promise((resolve) => setTimeout(resolve, 100));
  equal(localStorage.getItem("settings"), '{"marker":1}');

  r.unmount();
});
