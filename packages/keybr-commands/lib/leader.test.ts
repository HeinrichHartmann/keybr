import { test } from "node:test";
import { deepEqual, equal } from "rich-assert";
import { type LeaderNode, leaderPath, leaderTree } from "./leader.ts";
import { argumentLetters, type Command, onOff } from "./registry.ts";

test("letters of argument values", () => {
  deepEqual(argumentLetters(onOff(true)), ["o", "f"]);
  deepEqual(
    argumentLetters({
      label: "",
      values: () => ["off", "word", "lesson"],
      letters: "owl",
    }),
    ["o", "w", "l"],
  );
  deepEqual(
    argumentLetters({
      label: "",
      values: () => ["exact", "lowercase", "capitals"],
    }),
    ["e", "l", "c"],
  );
  deepEqual(
    argumentLetters({ label: "", values: () => ["code-dark", "code-light"] }),
    ["c", "a"],
  );
});

const make = (name: string, extra: Partial<Command> = {}): Command => ({
  name,
  description: name,
  run: () => {},
  ...extra,
});

const walk = (node: LeaderNode, keys: string): LeaderNode | undefined => {
  for (const key of keys) {
    if (node.kind !== "group") return undefined;
    const next = node.children.get(key);
    if (next == null) return undefined;
    node = next;
  }
  return node;
};

test("leader paths default to the initials of the name", () => {
  equal(leaderPath(make("random-verse")), "rv");
  equal(leaderPath(make("random-verse", { leader: "rx" })), "rx");
});

test("build the leader tree and report conflicts", () => {
  const { root, conflicts } = leaderTree([
    make("random-verse"),
    make("random-library", { leader: "rl" }),
    make("restart-lesson"), // also "rl"
    make("execute-command", { hidden: true }),
    make("close-appearance", { leader: "" }),
  ]);
  const group = walk(root, "r");
  equal(group?.kind, "group");
  equal(group?.kind === "group" && group.label, "Random");
  const verse = walk(root, "rv");
  equal(verse?.kind === "command" && verse.command.name, "random-verse");
  const library = walk(root, "rl");
  equal(library?.kind === "command" && library.command.name, "random-library");
  deepEqual(conflicts, ["restart-lesson"]);
  equal(walk(root, "ec"), undefined);
  equal(walk(root, "ca"), undefined);
});
