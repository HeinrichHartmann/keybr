import { titleOf } from "./custom-text.ts";

export type HistoryEntry = {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly savedAt: number;
};

/** Pasted texts stay in this browser, under a fork-specific key. */
export const historyKey = "static-site.customText.history";

const limit = 30;

type Store = Pick<Storage, "getItem" | "setItem">;

export function readHistory(storage: Store | null): HistoryEntry[] {
  try {
    const value: unknown = JSON.parse(storage?.getItem(historyKey) ?? "[]");
    return Array.isArray(value)
      ? value.filter(
          (entry): entry is HistoryEntry =>
            entry != null &&
            typeof entry.id === "string" &&
            typeof entry.title === "string" &&
            typeof entry.text === "string" &&
            typeof entry.savedAt === "number",
        )
      : [];
  } catch {
    return [];
  }
}

/** Returns the new list, and whether it was saved. */
export function addToHistory(
  storage: Store | null,
  text: string,
  now = Date.now(),
): { readonly entries: HistoryEntry[]; readonly saved: boolean } {
  const previous = readHistory(storage);
  const entry = {
    id: String(now),
    title: titleOf(text),
    text,
    savedAt: now,
  };
  const entries = [entry, ...previous.filter((e) => e.text !== text)].slice(
    0,
    limit,
  );
  return { entries, saved: writeHistory(storage, entries) };
}

export function removeFromHistory(
  storage: Store | null,
  id: string,
): HistoryEntry[] {
  const entries = readHistory(storage).filter((entry) => entry.id !== id);
  writeHistory(storage, entries);
  return entries;
}

function writeHistory(storage: Store | null, entries: HistoryEntry[]) {
  try {
    if (storage == null) {
      return false;
    }
    storage.setItem(historyKey, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}
