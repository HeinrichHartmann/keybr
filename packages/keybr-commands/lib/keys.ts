/** A key binding such as `Escape`, `ArrowLeft`, `?` or `Ctrl+P`. */
export type KeySpec = string;

type Parsed = {
  readonly alt: boolean;
  readonly ctrl: boolean;
  readonly meta: boolean;
  readonly shift: boolean;
  readonly key: string;
};

const cache = new Map<string, Parsed>();

export function parseKey(spec: KeySpec): Parsed {
  let parsed = cache.get(spec);
  if (parsed == null) {
    const parts = spec.split("+");
    const key = parts.pop() || "+";
    const mods = new Set(parts);
    for (const mod of mods) {
      if (!["Alt", "Ctrl", "Meta", "Shift"].includes(mod)) {
        throw new TypeError(`Invalid key binding [${spec}]`);
      }
    }
    parsed = {
      alt: mods.has("Alt"),
      ctrl: mods.has("Ctrl"),
      meta: mods.has("Meta"),
      shift: mods.has("Shift"),
      key,
    };
    cache.set(spec, parsed);
  }
  return parsed;
}

type KeyEventLike = Pick<
  KeyboardEvent,
  "key" | "code" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey"
>;

export function matchesKey(spec: KeySpec, event: KeyEventLike): boolean {
  const { alt, ctrl, meta, shift, key } = parseKey(spec);
  if (
    event.altKey !== alt ||
    event.ctrlKey !== ctrl ||
    event.metaKey !== meta
  ) {
    return false;
  }
  if (key.length === 1) {
    // A printed character already says whether Shift was needed (`?`, `P`).
    return (
      event.key.toLowerCase() === key.toLowerCase() &&
      (!shift || event.shiftKey)
    );
  }
  return (event.key === key || event.code === key) && event.shiftKey === shift;
}

const symbols: Record<string, string> = {
  ArrowLeft: "←",
  ArrowRight: "→",
  ArrowUp: "↑",
  ArrowDown: "↓",
  Escape: "Esc",
  Comma: ",",
  Period: ".",
  Enter: "Enter",
};

/** A short label for the keyboard help and the command line. */
export function formatKey(spec: KeySpec): string {
  const { alt, ctrl, meta, shift, key } = parseKey(spec);
  return [
    ctrl && "Ctrl",
    alt && "Alt",
    meta && "Meta",
    shift && "Shift",
    symbols[key] ?? (key.length === 1 ? key.toUpperCase() : key),
  ]
    .filter(Boolean)
    .join("+");
}
