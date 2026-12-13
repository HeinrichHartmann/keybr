import { matchingProps } from "@keybr/lesson";
import { Settings, SettingsContext, useSettings } from "@keybr/settings";
import { type ReactNode, useMemo } from "react";

const fields = [
  [matchingProps.skipPunctuation, true],
  [matchingProps.acceptLowercase, true],
  [matchingProps.showCapitals, false],
] as const;

/** Matching choices belong to this tab, not the saved language or book. */
export function SessionMatching({ children }: { children: ReactNode }) {
  const { settings, updateSettings } = useSettings();
  const scoped = useMemo(() => {
    let result = settings;
    for (const [prop, initial] of fields) {
      const value = sessionStorage.getItem(prop.key);
      result = result.set(prop, value == null ? initial : value === "true");
    }
    return result;
  }, [settings]);
  return (
    <SettingsContext.Provider
      value={{
        settings: scoped,
        updateSettings: (next) => {
          const saved = next.toJSON();
          for (const [prop, initial] of fields) {
            const value = next.get(prop, initial);
            if (value !== initial)
              sessionStorage.setItem(prop.key, String(value));
            else sessionStorage.removeItem(prop.key);
            delete saved[prop.key];
          }
          updateSettings(new Settings(saved));
        },
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}
