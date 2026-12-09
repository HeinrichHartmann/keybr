import { Cookie } from "@fastr/headers";
import { ThemePrefs } from "@keybr/themes";

/**
 * Reads the theme preferences from the cookie string and sets the theme data
 * attributes on the element. The server used to render these attributes, the
 * static app has to do it before React renders (design D10).
 */
export function applyThemeAttributes(
  element: HTMLElement,
  cookie: string,
): ThemePrefs {
  const prefs = ThemePrefs.deserialize(
    Cookie.parse(cookie).get(ThemePrefs.cookieKey),
  );
  for (const [name, value] of Object.entries(
    ThemePrefs.dataAttributes(prefs),
  )) {
    element.setAttribute(name, value);
  }
  return prefs;
}
