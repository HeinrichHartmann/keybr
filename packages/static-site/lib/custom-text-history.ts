export type HistoryEntry = {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly savedAt: number;
};

/**
 * The "Past texts" of the former Custom Text page. They are only read once,
 * to move them to the Custom shelf (see `migrateHistory()`).
 */
export const historyKey = "static-site.customText.history";

type Store = Pick<Storage, "getItem">;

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
