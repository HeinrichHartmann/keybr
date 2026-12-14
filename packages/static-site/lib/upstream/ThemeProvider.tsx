// Copied from packages/keybr-pages-browser/lib/themes/ThemeProvider.tsx at upstream commit a5b1c67a.
// Import paths were adjusted, and the interface font is always the default
// (fork change, see withDefaultFont). The cookie is per local profile (fork
// change, see profiles.ts). See docs/fork.md.
import { Cookie, SetCookie } from "@fastr/headers";
import {
  ThemeContext,
  ThemePrefs,
  usePreferredColorScheme,
} from "@keybr/themes";
import { useFullscreen } from "@keybr/widget";
import { type ReactNode, useState } from "react";
import { activeProfileId, themeCookieKey } from "../profiles.ts";
import { withDefaultFont } from "../theme.ts";

export function ThemeProvider({ children }: { readonly children: ReactNode }) {
  const fullscreenTarget =
    document.querySelector("[data-fullscreen-target]") ??
    document.querySelector("main") ??
    document.documentElement;

  const [fullscreenState, toggleFullscreen] = useFullscreen(fullscreenTarget);
  const [{ color, font }, setPrefs] = useState(() => readPrefs());
  const [hash, setHash] = useState(0);
  usePreferredColorScheme();

  return (
    <ThemeContext.Provider
      value={{
        fullscreenState,
        color,
        font,
        hash,
        toggleFullscreen,
        switchColor: (id) => {
          const prefs = new ThemePrefs({ color: id, font });
          switchTheme(prefs);
          setPrefs(prefs);
          setHash(hash + 1);
          storePrefs(prefs);
        },
        switchFont: (id) => {
          const prefs = new ThemePrefs({ color, font: id });
          switchTheme(prefs);
          setPrefs(prefs);
          setHash(hash + 1);
          storePrefs(prefs);
        },
        refresh: () => {
          setHash(hash + 1);
        },
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

function switchTheme(prefs: ThemePrefs) {
  ((elem) => {
    elem.setAttribute(ThemePrefs.colorAttrName, prefs.color);
    elem.setAttribute(ThemePrefs.fontAttrName, prefs.font);
  })(document.documentElement);
}

function readPrefs() {
  return withDefaultFont(
    ThemePrefs.deserialize(
      Cookie.parse(document.cookie).get(themeCookieKey(activeProfileId())),
    ),
  );
}

function storePrefs(prefs: ThemePrefs) {
  document.cookie = String(
    new SetCookie(
      themeCookieKey(activeProfileId()),
      ThemePrefs.serialize(prefs),
      {
        maxAge: 100 * 24 * 60 * 60,
        sameSite: "Lax",
      },
    ),
  );
}
