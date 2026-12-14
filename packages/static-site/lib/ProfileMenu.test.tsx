import { test } from "node:test";
import { PageDataContext } from "@keybr/pages-shared";
import { cleanup, render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { equal, isNull } from "rich-assert";
import { createPageData } from "./locale.ts";
import { ProfileMenu } from "./ProfileMenu.tsx";
import {
  addProfile,
  readRegistry,
  renameProfile,
  writeRegistry,
} from "./profiles.ts";

test.beforeEach(() => {
  localStorage.clear();
});

test.afterEach(() => {
  cleanup();
});

function renderMenu(reload: () => void = () => {}) {
  return render(
    <PageDataContext.Provider value={createPageData("en")}>
      <MemoryRouter>
        <ProfileMenu reload={reload} />
      </MemoryRouter>
    </PageDataContext.Provider>,
  );
}

test("no avatar with a single profile", () => {
  const r = renderMenu();
  isNull(r.queryByRole("button"));
});

test("a renamed single profile shows its avatar", () => {
  writeRegistry(
    localStorage,
    renameProfile(readRegistry(localStorage), "default", "Anna"),
  );
  const r = renderMenu();
  r.getByRole("button", { name: "Anna" });
});

test("the avatar menu switches to another person", async () => {
  writeRegistry(localStorage, addProfile(readRegistry(localStorage), "Anna"));
  const reloads: number[] = [];
  const r = renderMenu(() => reloads.push(1));
  await userEvent.click(r.getByRole("button", { name: "Default" }));
  await userEvent.click(r.getByRole("menuitem", { name: /Anna/ }));
  equal(reloads.length, 1);
  const registry = readRegistry(localStorage);
  equal(
    registry.profiles.find(({ id }) => id === registry.current)?.name,
    "Anna",
  );
});
