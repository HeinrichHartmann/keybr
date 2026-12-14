import { test } from "node:test";
import { commands } from "@keybr/commands";
import { FakeIntlProvider } from "@keybr/intl";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { deepEqual, equal, isTrue } from "rich-assert";
import { ProfileCommands } from "./ProfileCommands.tsx";
import { addProfile, readRegistry, writeRegistry } from "./profiles.ts";

test.afterEach(() => {
  cleanup();
  localStorage.clear();
});

test("set-profile switches to the named profile and reloads", () => {
  writeRegistry(localStorage, addProfile(readRegistry(localStorage), "Anna"));
  const reloads: number[] = [];
  render(
    <FakeIntlProvider>
      <MemoryRouter>
        <ProfileCommands reload={() => reloads.push(1)} />
      </MemoryRouter>
    </FakeIntlProvider>,
  );
  const command = commands.find("set-profile")!;
  deepEqual(command.argument?.values(), ["Default", "Anna"]);
  equal(command.argument?.current, "Default");
  isTrue(commands.find("set-profile")?.keys == null);
  commands.execute("set-profile", "Default"); // Already active: nothing happens.
  equal(reloads.length, 0);
  commands.execute("set-profile", "Anna");
  equal(reloads.length, 1);
  const registry = readRegistry(localStorage);
  equal(
    registry.profiles.find(({ id }) => id === registry.current)?.name,
    "Anna",
  );
});
