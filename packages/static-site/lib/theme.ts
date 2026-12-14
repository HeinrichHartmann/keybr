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
  key: string = ThemePrefs.cookieKey,
): ThemePrefs {
  const prefs = withDefaultFont(
    ThemePrefs.deserialize(Cookie.parse(cookie).get(key)),
  );
  for (const [name, value] of Object.entries(
    ThemePrefs.dataAttributes(prefs),
  )) {
    element.setAttribute(name, value);
  }
  return prefs;
}

/**
 * The interface always uses the default font (Open Sans). The font menu picks
 * the typing text font instead, so a previously stored interface font is
 * ignored.
 */
export function withDefaultFont(prefs: ThemePrefs): ThemePrefs {
  return new ThemePrefs({ color: prefs.color, font: null });
}
