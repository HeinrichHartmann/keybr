import { KeyCharacters, type KeyShape } from "@keybr/keyboard";
import { soundOfKey } from "./synth.ts";

export type SoundGroup =
  "vowel" | "stop" | "fricative" | "nasal" | "liquid" | "digit" | "drum";

/** The sound group of a typed character, as played by the melodic theme. */
export function soundGroupOf(key: string): SoundGroup | null {
  const sound = soundOfKey(key);
  if (sound == null) {
    return null;
  }
  switch (sound.kind) {
    case "vowel":
    case "stop":
    case "fricative":
    case "nasal":
    case "liquid":
    case "digit":
      return sound.kind;
    default:
      return "drum";
  }
}

/**
 * The sound group of a virtual keyboard key, by its primary character.
 * Use it to color the keyboard by sound instead of by finger.
 */
export function soundGroupOfShape(shape: KeyShape): SoundGroup | null {
  if (shape.id === "Space") {
    return "drum";
  }
  const { a } = shape;
  if (KeyCharacters.isCodePoint(a)) {
    return soundGroupOf(String.fromCodePoint(a));
  }
  return null;
}
