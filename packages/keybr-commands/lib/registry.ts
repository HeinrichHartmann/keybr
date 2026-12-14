import { type KeySpec, matchesKey } from "./keys.ts";

/**
 * A user action. Every toolbar button and every keyboard shortcut runs a
 * command by name; the key bindings are part of the registration.
 */
export type Command = {
  /** The name typed in the command line, for example `restart-lesson`. */
  readonly name: string;
  readonly description: string;
  readonly keys?: readonly KeySpec[];
  /**
   * Where the keys work. `typing` binds them only while the typing area has
   * the focus (the arrow keys), `global` everywhere.
   */
  readonly scope?: "global" | "typing";
  /** When two commands bind the same key, the higher priority wins. */
  readonly priority?: number;
  /** A disabled command is not offered and its keys do nothing. */
  readonly enabled?: boolean;
  /**
   * Commands that open something (a dialog, a panel) keep the focus there;
   * all others return the focus to the typing area afterwards.
   */
  readonly keepFocus?: boolean;
  /** Listed in the command line (default), or only bound to keys and buttons. */
  readonly hidden?: boolean;
  /**
   * The keys after the leader key (Ctrl+J), for example `rv`. By default the
   * initials of the words of the name; `""` leaves the command out.
   */
  readonly leader?: string;
  /**
   * A command with an argument is completed in two steps: `name value`.
   * Modes are set, never toggled: `set-hard-mode word`, `set-sound off`.
   */
  readonly argument?: Argument;
  readonly run: (argument?: string) => void;
};

export type Argument = {
  readonly label: string;
  readonly values: () => readonly string[];
  /** The value in use, marked in the lists. */
  readonly current?: string;
  /** One letter per value for the leader menu, by default the first letter. */
  readonly letters?: string;
};

/** The argument of a mode that is on or off. */
export function onOff(current: boolean): Argument {
  return {
    label: "on|off",
    values: () => ["on", "off"],
    current: current ? "on" : "off",
    letters: "of",
  };
}

/** The letters of the values of an argument in the leader menu. */
export function argumentLetters(argument: Argument): string[] {
  const values = argument.values();
  const used = new Set<string>();
  return values.map((value, index) => {
    let letter = argument.letters?.[index] ?? value[0]?.toLowerCase();
    if (!letter || used.has(letter))
      letter = [..."abcdefghijklmnopqrstuvwxyz0123456789"].find(
        (c) => !used.has(c),
      )!;
    used.add(letter);
    return letter;
  });
}

/**
 * Counts the open command overlays (Ctrl+P, Ctrl+J). While one is open the
 * controls are shown, so the user sees the state a command changes.
 */
let overlays = 0;
const overlayListeners = new Set<() => void>();
export const commandOverlay = {
  open() {
    overlays++;
    for (const listener of overlayListeners) listener();
    return () => {
      overlays--;
      for (const listener of overlayListeners) listener();
    };
  },
  isOpen: () => overlays > 0,
  subscribe(listener: () => void) {
    overlayListeners.add(listener);
    return () => {
      overlayListeners.delete(listener);
    };
  },
};

type Entry = { readonly command: Command; readonly seq: number };

export class CommandRegistry {
  readonly #entries = new Set<Entry>();
  readonly #listeners = new Set<() => void>();
  #seq = 0;
  #snapshot: readonly Command[] = [];

  /** Registers commands, returns the function to remove them again. */
  add(commands: readonly Command[]): () => void {
    const entries = commands.map((command) => ({ command, seq: this.#seq++ }));
    for (const entry of entries) this.#entries.add(entry);
    this.#changed();
    return () => {
      for (const entry of entries) this.#entries.delete(entry);
      this.#changed();
    };
  }

  /** The available commands, one per name, sorted by name. */
  list = (): readonly Command[] => this.#snapshot;

  find(name: string): Command | undefined {
    return this.#candidates((command) => command.name === name)[0];
  }

  /** Runs the named command, returns false if it is not available. */
  execute = (name: string, argument?: string): boolean => {
    const command = this.find(name);
    if (command == null) return false;
    run(command, argument);
    return true;
  };

  /** The command a key event runs, if any. */
  match(event: KeyboardEvent): Command | undefined {
    if (event.defaultPrevented || event.isComposing) return undefined;
    const target = event.target instanceof Element ? event.target : null;
    const typing =
      target instanceof HTMLTextAreaElement &&
      target.closest("[data-practice-passage]") != null;
    const editing =
      target != null &&
      ((target instanceof HTMLElement && target.isContentEditable) ||
        target.closest(
          "input, textarea, select, [role=textbox], [role=listbox], [role=menu], dialog, [role=dialog]",
        ) != null);
    const printable =
      event.key.length === 1 && !event.ctrlKey && !event.metaKey;
    // Enter activates the focused button or link, not a command.
    const activating =
      event.key === "Enter" &&
      target?.closest("button, a[href], [role=button], select, input") != null;
    if (activating) return undefined;
    return this.#candidates(
      (command) =>
        (command.keys ?? []).some((key) => matchesKey(key, event)) &&
        (command.scope !== "typing" || typing) &&
        // Characters are typed, not commands, in any text field.
        !(printable && (typing || editing)),
    )[0];
  }

  /** The keydown listener installed once on the window. */
  dispatch = (event: KeyboardEvent): void => {
    const command = this.match(event);
    if (command == null) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) run(command);
  };

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  #candidates(filter: (command: Command) => boolean): Command[] {
    return [...this.#entries]
      .filter(({ command }) => command.enabled !== false && filter(command))
      .sort(
        (a, b) =>
          (b.command.priority ?? 0) - (a.command.priority ?? 0) ||
          b.seq - a.seq,
      )
      .map(({ command }) => command);
  }

  #changed() {
    const byName = new Map<string, Command>();
    for (const command of this.#candidates(() => true)) {
      if (!byName.has(command.name)) byName.set(command.name, command);
    }
    this.#snapshot = [...byName.values()].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const listener of this.#listeners) listener();
  }
}

function run(command: Command, argument?: string) {
  command.run(argument);
  if (!command.keepFocus) focusTyping();
}

/**
 * Returns the focus to the visible typing area after the page has updated,
 * unless the user has moved on to a field, a dialog or a menu.
 */
export function focusTyping() {
  if (typeof window === "undefined") return;
  setTimeout(() => {
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (document.querySelector("dialog[open]")) return;
      const typing = [
        ...document.querySelectorAll<HTMLTextAreaElement>(
          "[data-practice-passage] textarea",
        ),
      ].find((element) => !element.closest("[hidden]"));
      if (typing == null) return;
      if (active === typing) {
        // A closing modal dialog restores the focus without a focus event
        // reaching the app, which then ignores the keys as typed while
        // unfocused. Focus again so the practice screen sees the focus.
        typing.blur();
      } else if (
        active != null &&
        active !== document.body &&
        !active.closest("[role=toolbar], button")
      ) {
        return;
      }
      typing.focus({ preventScroll: true });
    });
  }, 0);
}

/** The commands of the app. */
export const commands = new CommandRegistry();

let installed = false;

/** Installs the one keydown listener that dispatches all key bindings. */
export function installKeyBindings(registry = commands) {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("keydown", registry.dispatch);
}

/**
 * The typing rule: a key with Ctrl (or Cmd) is a command, every other key
 * that types something is typing input and belongs in the typing area,
 * wherever the focus is. Real text fields, open menus and dialogs keep their
 * keys. Alt stays typing input, it types characters on a Mac.
 */
export function isStrayTypingKey(event: KeyboardEvent): boolean {
  const target = event.target;
  return !(
    event.defaultPrevented ||
    event.isComposing ||
    event.ctrlKey ||
    event.metaKey ||
    (event.key.length !== 1 &&
      event.key !== "Dead" &&
      event.key !== "Enter" &&
      event.key !== "Backspace") ||
    !(target instanceof HTMLElement) ||
    target.isContentEditable ||
    target.closest(
      "input, textarea, select, [role=textbox], [role=menu], [role=listbox], [role=dialog], dialog, [aria-expanded=true]",
    )
  );
}
