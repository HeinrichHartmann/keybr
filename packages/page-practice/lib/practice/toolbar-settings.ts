import { enumProp } from "@keybr/settings";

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
