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

const designs: Record<string, [string, SoundTheme]> = {
  "system": ["Ubuntu Mono", SoundTheme.DEFAULT],
  "light": ["Open Sans", SoundTheme.DEFAULT],
  "dark": ["Roboto Mono", SoundTheme.MECHANICAL1],
  "gray": ["Roboto", SoundTheme.MECHANICAL2],
  "yellow": ["Rubik", SoundTheme.DEFAULT],
  "garden": ["Shantell Sans", SoundTheme.DEFAULT],
  "coffee": ["Spectral", SoundTheme.TYPEWRITER1],
  "typewriter": ["Courier Prime", SoundTheme.TYPEWRITER2],
  "handwriting": ["Gloria Hallelujah", SoundTheme.DEFAULT],
  "modern-classic": ["Merriweather", SoundTheme.MECHANICAL2],
  "music": ["Nunito", SoundTheme.MUSIC],
  "chocolate": ["Newsreader", SoundTheme.TYPEWRITER2],
  "honey": ["Cormorant", SoundTheme.TYPEWRITER1],
};
export const themeFields = [
  ...Object.values(textDisplayProps),
  keyboardProps.colors,
  keyboardProps.pointers,
  soundProps.soundTheme,
];
export function preset(id: string) {
  const [family, sound] = designs[id];
  return new Settings()
    .set(textDisplayProps.font, Font.ALL.get(`${family}-400-normal`))
    .set(textDisplayProps.boldInk, id === "typewriter")
    .set(textDisplayProps.outlineGuides, id === "typewriter")
    .set(
      textDisplayProps.impression,
      id === "typewriter" || id === "handwriting"
        ? Impression.Subtle
        : Impression.Off,
    )
    .set(
      textDisplayProps.whitespaceStyle,
      id === "handwriting" || id === "typewriter"
        ? WhitespaceStyle.Space
        : WhitespaceStyle.Bullet,
    )
    .set(
      textDisplayProps.caretMovementStyle,
      id === "modern-classic"
        ? CaretMovementStyle.Jumping
        : CaretMovementStyle.Smooth,
    )
    .set(
      textDisplayProps.caretShapeStyle,
      id === "modern-classic"
        ? CaretShapeStyle.Box
        : ["coffee", "chocolate", "honey", "handwriting"].includes(id)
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
    typeof value.custom !== "boolean" ||
    (value.custom && !value.draft) ||
    (value.draft && COLORS.find(value.draft.base).id !== value.draft.base)
  )
    throw new Error("Invalid stored appearance workspace");
  return value;
}
