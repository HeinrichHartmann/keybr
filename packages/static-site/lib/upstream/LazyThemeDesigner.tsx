// Copied from packages/keybr-pages-browser/lib/themes/LazyThemeDesigner.tsx at upstream commit a5b1c67a.
// The static site embeds the designer in the full Appearance workspace.
import { ThemeDesigner } from "@keybr/theme-designer";

export default function LazyThemeDesigner() {
  return <ThemeDesigner expanded={true} />;
}
