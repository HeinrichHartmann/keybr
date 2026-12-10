// Copied from packages/keybr-pages-browser/lib/themes/LazyThemeDesigner.tsx at upstream commit a5b1c67a.
// The static site embeds the designer in the full Appearance workspace.
import { ThemeEditor } from "@keybr/theme-designer";
import { useAppearance } from "../AppearanceWorkspace.tsx";

export default function LazyThemeDesigner() {
  const { palette, editPalette } = useAppearance();
  return (
    palette && (
      <ThemeEditor
        expanded={true}
        value={{ theme: palette, setTheme: editPalette }}
      />
    )
  );
}
