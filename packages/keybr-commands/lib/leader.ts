import { type Command } from "./registry.ts";

/** The names of the first layer of the leader tree. */
export const leaderGroups: Record<string, { en: string; de: string }> = {
  r: { en: "Random", de: "Zufall" },
  n: { en: "Navigate", de: "Navigieren" },
  l: { en: "Lesson", de: "Lektion" },
  s: { en: "Set", de: "Einstellen" },
  o: { en: "Open", de: "Öffnen" },
};

export type LeaderNode =
  | {
      readonly kind: "group";
      readonly key: string;
      readonly label: string;
      readonly children: Map<string, LeaderNode>;
    }
  | {
      readonly kind: "command";
      readonly key: string;
      readonly command: Command;
    };

/**
 * The key sequence of a command after the leader key: its own `leader`, or
 * by default the initials of the words of its name (`random-verse` → `rv`).
 */
export function leaderPath(command: Command): string {
  return (
    command.leader ??
    command.name
      .split("-")
      .map((word) => word[0])
      .join("")
  );
}

/**
 * Builds the tree of the leader key from the available commands. A command
 * whose path is taken, or runs through another command, is left out and
 * reported in `conflicts`.
 */
export function leaderTree(
  commands: readonly Command[],
  locale = "en",
): { root: LeaderNode & { kind: "group" }; conflicts: string[] } {
  const de = locale.startsWith("de");
  const root = {
    kind: "group" as const,
    key: "",
    label: "",
    children: new Map<string, LeaderNode>(),
  };
  const conflicts: string[] = [];
  for (const command of commands) {
    if (command.hidden || command.leader === "") continue;
    const path = leaderPath(command);
    let node: LeaderNode = root;
    let ok = true;
    for (let i = 0; i < path.length - 1 && ok; i++) {
      const key = path[i];
      const children: Map<string, LeaderNode> = node.children;
      let next = children.get(key);
      if (next == null) {
        const name = i === 0 ? leaderGroups[key] : undefined;
        next = {
          kind: "group",
          key,
          label: name ? (de ? name.de : name.en) : key,
          children: new Map(),
        };
        children.set(key, next);
      }
      if (next.kind === "group") node = next;
      else ok = false;
    }
    const last = path.at(-1);
    if (
      !ok ||
      last == null ||
      node.kind !== "group" ||
      node.children.has(last)
    ) {
      conflicts.push(command.name);
      continue;
    }
    node.children.set(last, { kind: "command", key: last, command });
  }
  return { root, conflicts };
}
