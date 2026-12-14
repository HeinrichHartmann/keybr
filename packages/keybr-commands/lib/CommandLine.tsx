import { useCombobox } from "downshift";
import { type ReactNode, useEffect, useRef, useState } from "react";
import * as styles from "./CommandLine.module.less";
import { completePrefix, completions } from "./complete.ts";
import { formatKey } from "./keys.ts";
import {
  type Command,
  commandOverlay,
  commands as registry,
  focusTyping,
} from "./registry.ts";
import { useCommandList, useCommands } from "./use-commands.ts";

const historyKey = "keybr.commands.history";

function readHistory(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(historyKey) ?? "[]");
    return Array.isArray(value)
      ? value.filter((v) => typeof v === "string")
      : [];
  } catch {
    return [];
  }
}

function remember(name: string) {
  const history = [name, ...readHistory().filter((n) => n !== name)];
  localStorage.setItem(historyKey, JSON.stringify(history.slice(0, 20)));
}

/**
 * The command line, like Emacs M-x: Ctrl+P opens it, typing filters the
 * commands, Tab completes the common prefix, Enter runs the command.
 */
export function CommandLine({
  placeholder = "Type a command",
  noMatch = "No such command",
  description = "Run a command by name",
}: {
  readonly placeholder?: string;
  readonly noMatch?: string;
  readonly description?: string;
}): ReactNode {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useCommands([
    {
      name: "execute-command",
      description,
      keys: ["Ctrl+P"],
      priority: 100,
      hidden: true,
      keepFocus: true,
      run: () => setOpen((open) => !open),
    },
  ]);
  useEffect(() => (open ? commandOverlay.open() : undefined), [open]);
  useEffect(() => {
    const element = dialog.current;
    if (element == null) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-label={description}
      onClose={() => {
        setOpen(false);
        focusTyping(); // Also after Esc, when no command runs.
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      {open && (
        <Prompt
          placeholder={placeholder}
          noMatch={noMatch}
          onRun={(command, argument) => {
            setOpen(false);
            remember(command.name);
            // Run after the dialog returned the focus to the page.
            setTimeout(() => registry.execute(command.name, argument), 0);
          }}
        />
      )}
    </dialog>
  );
}

type Item = {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly keys: string;
  readonly command: Command;
  readonly argument?: string;
};

/** Splits `name value` into the command and its argument. */
function parse(all: readonly Command[], input: string) {
  const match = /^(\S+)\s(.*)$/.exec(input);
  const command = match && all.find(({ name }) => name === match[1]);
  return command?.argument
    ? { command, argument: match![2] }
    : { command: null, argument: "" };
}

function Prompt({
  placeholder,
  noMatch,
  onRun,
}: {
  readonly placeholder: string;
  readonly noMatch: string;
  readonly onRun: (command: Command, argument?: string) => void;
}) {
  const all = useCommandList();
  const [input, setInput] = useState("");
  const [history] = useState(readHistory);
  const target = parse(all, input);
  const values = target.command?.argument?.values() ?? [];
  const query = target.argument.trim().toLowerCase();
  const items: Item[] = target.command
    ? values
        .filter((value) => value.toLowerCase().includes(query))
        .sort(
          (a, b) =>
            Number(!a.toLowerCase().startsWith(query)) -
            Number(!b.toLowerCase().startsWith(query)),
        )
        .map((value) => ({
          key: value,
          label: value,
          description:
            value === target.command!.argument?.current ? "● current" : "",
          keys: "",
          command: target.command!,
          argument: value,
        }))
    : completions(all, input, history).map((command) => ({
        key: command.name,
        label: command.name,
        description: command.argument
          ? `${command.description} <${command.argument.label}>`
          : command.description,
        keys: (command.keys ?? []).map(formatKey).join(" "),
        command,
      }));
  const choose = (item: Item) => {
    if (item.argument == null && item.command.argument) {
      setText.current(`${item.command.name} `); // Ask for the argument next.
    } else {
      onRun(item.command, item.argument);
    }
  };
  // Downshift owns the text of the input: a controlled `inputValue` loses
  // keys typed faster than React renders. `input` only mirrors the text.
  const setText = useRef<(text: string) => void>(() => {});
  const {
    getInputProps,
    getMenuProps,
    getItemProps,
    highlightedIndex,
    setHighlightedIndex,
    setInputValue,
  } = useCombobox<Item>({
    items,
    isOpen: true,
    selectedItem: null,
    defaultHighlightedIndex: 0,
    itemToString: (item) => item?.label ?? "",
    onInputValueChange: ({ inputValue }) => setInput(inputValue ?? ""),
    onSelectedItemChange: ({ selectedItem }) => {
      if (selectedItem) choose(selectedItem);
    },
  });
  setText.current = setInputValue;
  return (
    <>
      <div className={styles.prompt}>
        <span aria-hidden="true">&gt;</span>
        <input
          {...getInputProps({
            className: styles.input,
            placeholder,
            autoFocus: true,
            spellCheck: false,
            autoComplete: "off",
            onKeyDown: (event) => {
              if (event.key === "Tab") {
                event.preventDefault();
                (event.nativeEvent as any).preventDownshiftDefault = true;
                const completed = target.command
                  ? `${target.command.name} ${commonPrefix(
                      values.filter((v) => v.toLowerCase().startsWith(query)),
                      target.argument,
                    )}`
                  : completePrefix(all, input);
                if (completed !== input) {
                  setInputValue(completed);
                } else if (items.length > 0) {
                  // Nothing left to complete: cycle through the matches.
                  const step = event.shiftKey ? items.length - 1 : 1;
                  setHighlightedIndex(
                    (Math.max(highlightedIndex, 0) + step) % items.length,
                  );
                }
              } else if (event.key === "Enter") {
                event.preventDefault();
                (event.nativeEvent as any).preventDownshiftDefault = true;
                const exact = items.find(
                  ({ label }) =>
                    label.toLowerCase() ===
                    (target.command ? query : input.trim().toLowerCase()),
                );
                const item = exact ?? items[highlightedIndex] ?? items[0];
                if (item) choose(item);
              }
            },
          })}
        />
      </div>
      <ul {...getMenuProps({ className: styles.list })}>
        {items.map((item, index) => (
          <li
            key={item.key}
            {...getItemProps({ item, index, className: styles.item })}
            data-highlighted={highlightedIndex === index || undefined}
          >
            <span className={styles.name}>{item.label}</span>
            <span className={styles.description}>{item.description}</span>
            <span className={styles.keys}>{item.keys}</span>
          </li>
        ))}
        {items.length === 0 && <li className={styles.empty}>{noMatch}</li>}
      </ul>
    </>
  );
}

/** The longest common prefix of the values, at least the typed text. */
function commonPrefix(values: readonly string[], typed: string): string {
  if (values.length === 0) return typed;
  let prefix = values[0];
  for (const value of values) {
    while (!value.toLowerCase().startsWith(prefix.toLowerCase()))
      prefix = prefix.slice(0, -1);
  }
  return prefix.length > typed.length ? prefix : typed;
}
