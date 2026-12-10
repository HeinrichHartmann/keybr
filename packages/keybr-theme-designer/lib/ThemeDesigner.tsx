import { readTheme, storeTheme } from "@keybr/themes";
import { ErrorAlert, useDebounced } from "@keybr/widget";
import { useEffect, useState } from "react";
import { CustomThemeContext, type CustomThemeValue } from "./design/context.ts";
import { DesignPane } from "./design/DesignPane.tsx";
import { ExpandedGroupsContext } from "./design/Group.tsx";
import { customTheme } from "./themes/themes.ts";

export function ThemeDesigner({ expanded = false }: { expanded?: boolean }) {
  return <ThemeEditor value={usePersistentCustomTheme()} expanded={expanded} />;
}
export function ThemeEditor({
  value,
  expanded,
}: {
  value: CustomThemeValue;
  expanded: boolean;
}) {
  return (
    <CustomThemeContext.Provider value={value}>
      <ExpandedGroupsContext.Provider value={expanded}>
        <DesignPane expanded={expanded} />
      </ExpandedGroupsContext.Provider>
    </CustomThemeContext.Provider>
  );
}

export function usePersistentCustomTheme() {
  const [theme, setTheme] = useState(customTheme);
  const debouncedTheme = useDebounced(theme, 300);
  useEffect(() => {
    readTheme()
      .then(({ theme, error }) => {
        setTheme(customTheme.merge(theme));
        if (error) {
          ErrorAlert.report(error);
        }
      })
      .catch((err) => {
        console.error(err);
      });
  }, []);
  useEffect(() => {
    if (debouncedTheme !== customTheme) {
      storeTheme(debouncedTheme)
        .then(({ theme, error }) => {
          setTheme(theme);
          if (error) {
            ErrorAlert.report(error);
          }
        })
        .catch((err) => {
          console.error(err);
        });
    }
  }, [debouncedTheme]);
  return { theme, setTheme };
}
