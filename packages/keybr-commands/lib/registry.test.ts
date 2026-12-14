import { test } from "node:test";
import { deepEqual, equal, isFalse, isTrue } from "rich-assert";
import { completePrefix, completions } from "./complete.ts";
import { matchesKey } from "./keys.ts";
import { type Command, CommandRegistry } from "./registry.ts";

const make = (name: string, extra: Partial<Command> = {}): Command => ({
  name,
  description: name,
  run: () => {},
  ...extra,
});

const key = (key: string, mods: Partial<KeyboardEvent> = {}) =>
  ({
    key,
    code: "",
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...mods,
  }) as KeyboardEvent;

test("match keys", () => {
  isTrue(matchesKey("Escape", key("Escape")));
  isTrue(matchesKey("Ctrl+P", key("p", { ctrlKey: true })));
  isFalse(matchesKey("Ctrl+P", key("p")));
  isTrue(matchesKey("?", key("?", { shiftKey: true })));
  isFalse(matchesKey("ArrowLeft", key("ArrowLeft", { shiftKey: true })));
});

test("higher priority, then later registration wins; disabled is skipped", () => {
  const registry = new CommandRegistry();
  const ran: string[] = [];
  registry.add([make("a", { run: () => ran.push("a") })]);
  const remove = registry.add([make("a", { run: () => ran.push("b") })]);
  registry.add([make("a", { enabled: false, run: () => ran.push("c") })]);
  registry.execute("a");
  remove();
  registry.execute("a");
  deepEqual(ran, ["b", "a"]);
  equal(registry.list().length, 1);
});

test("complete commands", () => {
  const list = [
    make("random-verse"),
    make("random-chapter"),
    make("restart-lesson"),
    make("execute-command", { hidden: true }),
  ];
  deepEqual(
    completions(list, "r-c").map(({ name }) => name),
    ["random-chapter"],
  );
  equal(completePrefix(list, "ra"), "random-");
  equal(completePrefix(list, "random-"), "random-");
  equal(completePrefix(list, "e"), "e");
  equal(completions(list, "").length, 3);
});
