import { enumProp, Preferences } from "@keybr/settings";
import { useSyncExternalStore } from "react";
import { useIntl } from "react-intl";

export enum FontSize {
  Auto,
  S,
  M,
  L,
  XL,
}

export const fontSizeProp = enumProp(
  "prefs.practice.fontSize",
  FontSize,
  FontSize.Auto,
);

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const read = () => Preferences.get(fontSizeProp);
export function useTextSize() {
  const size = useSyncExternalStore(subscribe, read, () => FontSize.Auto);
  return ([undefined, "X0", "X1", "X2", "X3"] as const)[size];
}
export function FontSizePicker() {
  const { locale } = useIntl();
  const de = locale.startsWith("de");
  const label = de ? "Schriftgröße" : "Font size";
  const size = useSyncExternalStore(subscribe, read, () => FontSize.Auto);
  return (
    <select
      aria-label={label}
      title={
        de
          ? "Schriftgröße wählen oder automatisch anpassen lassen."
          : "Choose a text size or let Auto size the passage."
      }
      value={size}
      onChange={(e) => {
        Preferences.set(fontSizeProp, Number(e.currentTarget.value));
        for (const notify of listeners) notify();
      }}
    >
      {[FontSize.Auto, FontSize.S, FontSize.M, FontSize.L, FontSize.XL].map(
        (s) => (
          <option key={s} value={s}>
            {s === FontSize.Auto ? (de ? "Automatisch" : "Auto") : FontSize[s]}
          </option>
        ),
      )}
    </select>
  );
}
