import { type ReactNode, useEffect, useRef, useState } from "react";
import { type LeaderNode, leaderTree } from "./leader.ts";
import * as styles from "./LeaderMenu.module.less";
import {
  argumentLetters,
  type Command,
  commandOverlay,
  commands as registry,
} from "./registry.ts";
import { useCommandList, useCommands } from "./use-commands.ts";

/** How long the keys run blind before the menu shows the next layer. */
const pause = 150;

type Level =
  | { readonly kind: "group"; readonly node: LeaderNode & { kind: "group" } }
  | { readonly kind: "values"; readonly command: Command };

/**
 * The leader key: Ctrl+J, then letters walk a tree to a command (`r v` runs
 * `random-verse`). Fast sequences run without a menu; after a short pause a
 * centered menu shows where you are and the next layer. Backspace goes up,
 * Esc cancels. While the leader is active no key reaches the text.
 */
export function LeaderMenu({
  locale = "en",
}: {
  readonly locale?: string;
}): ReactNode {
  const de = locale.startsWith("de");
  const all = useCommandList();
  const [path, setPath] = useState<Level[] | null>(null);
  const [visible, setVisible] = useState(false);
  const [shake, setShake] = useState(0);
  const { root, conflicts } = leaderTree(all, locale);
  useEffect(() => {
    if (conflicts.length > 0)
      console.warn(`Leader key conflicts: ${conflicts.join(", ")}`);
  }, [conflicts.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  useCommands([
    {
      name: "leader",
      description: de
        ? "Befehlsbaum (Leader-Taste)"
        : "Command tree (leader key)",
      keys: ["Ctrl+J"],
      hidden: true,
      keepFocus: true,
      priority: 100,
      run: () => setPath((path) => (path ? null : [])),
    },
  ]);

  // Show the menu after a short pause on each level.
  const depth = path?.length ?? -1;
  useEffect(() => {
    if (depth < 0) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(true), pause);
    return () => clearTimeout(timer);
  }, [depth]);

  const levels: Level[] =
    path == null ? [] : [{ kind: "group", node: root }, ...path];
  const level = levels.at(-1);

  const close = () => setPath(null);
  const run = (command: Command, argument?: string) => {
    close();
    registry.execute(command.name, argument);
  };
  const choose = (key: string) => {
    if (level == null) return;
    if (level.kind === "values") {
      const argument = level.command.argument!;
      const value = argument.values()[argumentLetters(argument).indexOf(key)];
      if (value != null) run(level.command, value);
      else setShake((n) => n + 1);
      return;
    }
    const next = level.node.children.get(key);
    if (next == null) {
      setShake((n) => n + 1);
    } else if (next.kind === "group") {
      setPath([...path!, { kind: "group", node: next }]);
    } else if (next.command.argument) {
      setPath([...path!, { kind: "values", command: next.command }]);
    } else {
      run(next.command);
    }
  };
  const latest = useRef({ choose, close, path });
  latest.current = { choose, close, path };

  // While the leader is active, every key belongs to the menu.
  const active = path != null;
  useEffect(() => (active ? commandOverlay.open() : undefined), [active]);
  useEffect(() => {
    if (!active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Control" || event.key === "Shift") return;
      if (event.ctrlKey && event.key.toLowerCase() === "j") return; // toggles
      if (event.ctrlKey || event.metaKey) {
        latest.current.close();
        return; // Another command; let it run.
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      const { path } = latest.current;
      if (event.key === "Escape") {
        latest.current.close();
      } else if (event.key === "Backspace") {
        if (path!.length === 0) latest.current.close();
        else setPath(path!.slice(0, -1));
      } else if (event.key.length === 1) {
        latest.current.choose(event.key.toLowerCase());
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!(event.target as Element | null)?.closest?.(`.${styles.menu}`))
        latest.current.close();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, [active]);

  if (!active || !visible || level == null) return null;
  const valueLetters =
    level.kind === "values" && level.command.argument
      ? argumentLetters(level.command.argument)
      : [];
  const crumbs = [
    "Ctrl+J",
    ...levels
      .slice(1)
      .map((l) =>
        l.kind === "group"
          ? `${l.node.key} ${l.node.label}`
          : `${leaderKey(l.command)} ${l.command.name}`,
      ),
  ];
  const entries =
    level.kind === "group"
      ? [...level.node.children.values()]
          .sort((a, b) => a.key.localeCompare(b.key))
          .map((node) => (
            <Entry
              key={node.key}
              letter={node.key}
              onClick={() => choose(node.key)}
              label={
                node.kind === "group"
                  ? `${node.label} …`
                  : node.command.description +
                    (node.command.argument ? " …" : "")
              }
            />
          ))
      : (level.command.argument?.values() ?? []).map((value, index) => (
          <Entry
            key={value}
            letter={valueLetters[index]}
            onClick={() => choose(valueLetters[index])}
            mark={value === level.command.argument?.current ? "●" : " "}
            label={value}
          />
        ));
  return (
    <div
      className={styles.menu}
      role="dialog"
      aria-label={de ? "Befehlsbaum" : "Command tree"}
      data-shake={shake > 0 ? "" : undefined}
      key={shake}
    >
      <div className={styles.crumbs}>{crumbs.join(" › ")}</div>
      <ul className={styles.entries}>{entries}</ul>
      <div className={styles.hint}>
        {de
          ? "Rücktaste zurück · Esc abbrechen · Strg+P suchen"
          : "Backspace back · Esc cancel · Ctrl+P search"}
      </div>
    </div>
  );
}

function leaderKey(command: Command) {
  return command.leader?.at(-1) ?? command.name.split("-").at(-1)?.[0] ?? "";
}

function Entry({
  letter,
  label,
  detail,
  mark,
  onClick,
}: {
  readonly letter: string;
  readonly label: string;
  readonly detail?: string;
  readonly mark?: string;
  readonly onClick: () => void;
}) {
  return (
    <li className={styles.entry} onClick={onClick}>
      <kbd className={styles.letter}>{letter}</kbd>
      {mark != null && <span className={styles.mark}>{mark}</span>}
      <span>
        {label}
        {detail && <span className={styles.detail}>: {detail}</span>}
      </span>
    </li>
  );
}
