import { test } from "node:test";
import { PageDataContext } from "@keybr/pages-shared";
import { cleanup, render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { deepEqual, equal, isNull } from "rich-assert";
import { createPageData } from "./locale.ts";
import {
  addProfile,
  ProfileStorage,
  readRegistry,
  writeRegistry,
} from "./profiles.ts";
import ProfilesPage, { ProfileSwitcher } from "./ProfilesPage.tsx";

test.beforeEach(() => {
  localStorage.clear();
});

test.afterEach(() => {
  cleanup();
});

function renderPage(confirmed = true) {
  const reloads: number[] = [];
  const r = render(
    <PageDataContext.Provider value={createPageData("en")}>
      <ProfilesPage reload={() => reloads.push(1)} confirm={() => confirmed} />
    </PageDataContext.Provider>,
  );
  return { r, reloads };
}

test("add a profile, switch to it, rename the default one", async () => {
  const { r, reloads } = renderPage();
  r.getByText("Me");
  r.getByText("Typing now");
  await userEvent.type(
    r.getByPlaceholderText("Name of a new profile"),
    "Anna{Enter}",
  );
  r.getByText("Anna");
  equal(reloads.length, 0);
  await userEvent.click(r.getByRole("button", { name: "Switch" }));
  equal(reloads.length, 1);
  const registry = readRegistry(localStorage);
  equal(
    registry.profiles.find(({ id }) => id === registry.current)?.name,
    "Anna",
  );
  // Rename the default profile.
  await userEvent.click(r.getAllByRole("button", { name: "Rename" })[0]);
  const field = r.getByTitle("Rename");
  await userEvent.clear(field);
  await userEvent.type(field, "Dad{Enter}");
  deepEqual(
    readRegistry(localStorage).profiles.map(({ name }) => name),
    ["Dad", "Anna"],
  );
});

test("delete another profile with its data", async () => {
  const { r } = renderPage();
  await userEvent.type(
    r.getByPlaceholderText("Name of a new profile"),
    "Ben{Enter}",
  );
  const ben = readRegistry(localStorage).profiles[1];
  new ProfileStorage(localStorage, ben.id).setItem("settings", "{}");
  localStorage.setItem("settings", "dad");
  await userEvent.click(r.getByRole("button", { name: "Delete" }));
  isNull(r.queryByText("Ben"));
  equal(readRegistry(localStorage).profiles.length, 1);
  isNull(new ProfileStorage(localStorage, ben.id).getItem("settings"));
  equal(localStorage.getItem("settings"), "dad");
});

test("nothing is deleted without confirmation", async () => {
  const { r } = renderPage(false);
  await userEvent.type(
    r.getByPlaceholderText("Name of a new profile"),
    "Ben{Enter}",
  );
  await userEvent.click(r.getByRole("button", { name: "Delete" }));
  r.getByText("Ben");
});

test("the switcher on the profile page switches the person", async () => {
  writeRegistry(localStorage, addProfile(readRegistry(localStorage), "Anna"));
  const reloads: number[] = [];
  const r = render(
    <PageDataContext.Provider value={createPageData("en")}>
      <ProfileSwitcher reload={() => reloads.push(1)} />
    </PageDataContext.Provider>,
  );
  await userEvent.selectOptions(r.getByRole("combobox"), "Anna");
  equal(reloads.length, 1);
  const registry = readRegistry(localStorage);
  equal(
    registry.profiles.find(({ id }) => id === registry.current)?.name,
    "Anna",
  );
});
