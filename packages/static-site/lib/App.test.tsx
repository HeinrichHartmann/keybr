import { test } from "node:test";
import { Book } from "@keybr/content";
import { lessonProps } from "@keybr/lesson";
import { useSettings } from "@keybr/settings";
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

test("sidebar modes, book selection and language-specific resume", async () => {
  function Trainer() {
    const { settings } = useSettings();
    return <output>{settings.get(lessonProps.type).id}</output>;
  }
  const r = render(
    <App
      pages={{ ...pages, practice: Trainer }}
      buildInfo={buildInfo}
      initial={() => "en"}
    />,
  );
  await r.findByText("guided");
  await userEvent.click(r.getByRole("link", { name: "Common words" }));
  await r.findByText("wordlist");
  await userEvent.click(r.getByRole("link", { name: "Books" }));
  const pick = await r.findByRole("button", { name: /The Call of the Wild/ });
  equal(r.queryByRole("button", { name: /Wunderland/ }), null);
  await userEvent.click(pick);
  await r.findByText("books");
  await userEvent.click(r.getByRole("link", { name: "Guided lessons" }));
  await r.findByText("guided");
  await userEvent.click(r.getByRole("link", { name: "Books" }));
  await r.findByText(Book.EN_CALL_WILD.title);
  await userEvent.selectOptions(r.getByLabelText("Language"), "de");
  await userEvent.click(await r.findByRole("button", { name: /Wunderland/ }));
  await r.findByText(Book.DE_ALICE_WONDERLAND.title);
  await userEvent.selectOptions(r.getByLabelText("Sprache"), "en");
  await r.findByText(Book.EN_CALL_WILD.title);
  await userEvent.click(
    r.getByRole("link", { name: "Select a different book" }),
  );
  await r.findByRole("button", { name: /Wonderland/ });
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
