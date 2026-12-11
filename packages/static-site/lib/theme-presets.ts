import { keyboardProps } from "@keybr/keyboard";
import { type AnyProp, Settings } from "@keybr/settings";
import {
  CaretMovementStyle,
  CaretShapeStyle,
  Font,
  Impression,
  textDisplayProps,
  WhitespaceStyle,
} from "@keybr/textinput";
import { soundProps, SoundTheme } from "@keybr/textinput-sounds";
import { COLORS } from "@keybr/themes";

const designs: Record<string, [string, SoundTheme, number?]> = {
  "light": ["system-ui", SoundTheme.DEFAULT, 600],
  "code-light": ["Share Tech", SoundTheme.MECHANICAL1],
  "code-dark": ["Roboto Mono", SoundTheme.MECHANICAL1],
  "typewriter": ["Courier Prime", SoundTheme.TYPEWRITER2],
  "handwriting": ["Gloria Hallelujah", SoundTheme.DEFAULT],
  "modern-classic": ["Merriweather", SoundTheme.MECHANICAL2],
  "music": ["Nunito", SoundTheme.MUSIC],
};
export const themeFields = [
  ...Object.values(textDisplayProps),
  keyboardProps.colors,
  keyboardProps.pointers,
  soundProps.soundTheme,
];
export function isTypewriter(id: string) {
  return id === "typewriter" || id === "typewriter-dark";
}
export function preset(color: string) {
  // Paired themes share a base design.
  const id =
    color === "system" || color === "dark"
      ? "light"
      : isTypewriter(color)
        ? "typewriter"
        : color;
  const [family, sound, weight = 400] = designs[id];
  return new Settings()
    .set(textDisplayProps.font, Font.ALL.get(`${family}-${weight}-normal`))
    .set(textDisplayProps.boldInk, id === "typewriter")
    .set(
      textDisplayProps.impression,
      id === "handwriting" ? Impression.Subtle : Impression.Off,
    )
    .set(
      textDisplayProps.whitespaceStyle,
      id === "handwriting" || id === "typewriter"
        ? WhitespaceStyle.Space
        : WhitespaceStyle.Bullet,
    )
    .set(
      textDisplayProps.caretMovementStyle,
      ["light", "code-light", "code-dark", "modern-classic"].includes(id)
        ? CaretMovementStyle.Jumping
        : CaretMovementStyle.Smooth,
    )
    .set(
      textDisplayProps.caretShapeStyle,
      id === "code-dark"
        ? CaretShapeStyle.Block
        : id === "modern-classic"
          ? CaretShapeStyle.Box
          : id === "light" || id === "handwriting"
            ? CaretShapeStyle.Line
            : CaretShapeStyle.Underline,
    )
    .set(soundProps.soundTheme, sound);
}
export function themeValues(settings: Settings) {
  const entry = (prop: AnyProp<unknown>) => [
    prop.key,
    prop.toJson(settings.get(prop)),
  ];
  return Object.fromEntries(themeFields.map(entry));
}
export function withTheme(settings: Settings, values: Settings) {
  return new Settings({ ...settings.toJSON(), ...themeValues(values) });
}
export type Draft = {
  base: string;
  values: Record<string, unknown>;
  remote: string | null;
};
export type Workspace = {
  custom: boolean;
  draft: Draft | null;
  useLocalTypewriterFont?: boolean;
};
export const workspaceKey = "static-site.appearance.workspace";
export function readWorkspace(): Workspace | null {
  const raw = localStorage.getItem(workspaceKey);
  if (!raw) return null;
  const value = JSON.parse(raw) as Workspace;
  if (
    value.draft &&
    ["gray", "yellow", "garden", "coffee", "chocolate", "honey"].includes(
      value.draft.base,
    )
  ) {
    value.draft.base = COLORS.default.id;
  }
  if (
    typeof value.custom !== "boolean" ||
    (value.custom && !value.draft) ||
    (value.draft && COLORS.find(value.draft.base).id !== value.draft.base)
  )
    throw new Error("Invalid stored appearance workspace");
  return value;
}
