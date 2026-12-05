import { type Settings, useSettings } from "@keybr/settings";
import { Feedback } from "@keybr/textinput";
import { useMemo } from "react";
import { PlaySounds, soundProps, SoundTheme } from "./settings.ts";
import { Theme } from "./sound.ts";
import { playKeySound, rowOf, soundOfKey } from "./synth.ts";
import { defaultTheme } from "./themes/default.ts";
import { mechanical1 } from "./themes/mechanical1.ts";
import { mechanical2 } from "./themes/mechanical2.ts";
import { piano } from "./themes/piano.ts";
import { typewriter1 } from "./themes/typewriter1.ts";
import { typewriter2 } from "./themes/typewriter2.ts";

export function useSoundPlayer() {
  const { settings } = useSettings();
  return useMemo(() => makeSoundPlayer(settings), [settings]);
}

export function useKeySoundPlayer() {
  const { settings } = useSettings();
  return useMemo(() => makeKeySoundPlayer(settings), [settings]);
}

/**
 * Plays a sound for every physical key press, regardless of whether
 * the typed character was correct. Only melodic themes use this.
 */
export function makeKeySoundPlayer(
  settings: Settings,
): (event: { readonly key: string; readonly code?: string }) => void {
  const playSounds = settings.get(soundProps.playSounds);
  const soundVolume = settings.get(soundProps.soundVolume);
  const soundTheme = settings.get(soundProps.soundTheme);
  if (
    soundTheme !== SoundTheme.PIANO ||
    (playSounds !== PlaySounds.All && playSounds !== PlaySounds.KeysOnly)
  ) {
    return () => {};
  }
  return ({ key, code }) => {
    const sound = soundOfKey(key);
    if (sound != null) {
      playKeySound(sound, rowOf(code), soundVolume);
    }
  };
}

export function makeSoundPlayer(settings: Settings) {
  const playSounds = settings.get(soundProps.playSounds);
  const soundVolume = settings.get(soundProps.soundVolume);
  const soundTheme = settings.get(soundProps.soundTheme);
  if (playSounds === PlaySounds.None) {
    return () => {};
  }
  const theme = loadTheme(soundTheme);
  // Melodic themes play notes on key presses instead, see `makeKeySoundPlayer`.
  const clicks = soundTheme !== SoundTheme.PIANO;
  return (feedback: Feedback) => {
    if (playSounds === PlaySounds.All) {
      switch (feedback) {
        case Feedback.Succeeded:
        case Feedback.Recovered:
          if (clicks) {
            theme.play("click", soundVolume);
          }
          break;
        case Feedback.Failed:
          theme.play("blip", soundVolume);
          break;
      }
    }
    if (playSounds === PlaySounds.ErrorsOnly) {
      switch (feedback) {
        case Feedback.Failed:
          theme.play("blip", soundVolume);
          break;
      }
    }
    if (playSounds === PlaySounds.KeysOnly) {
      switch (feedback) {
        case Feedback.Succeeded:
        case Feedback.Recovered:
          if (clicks) {
            theme.play("click", soundVolume);
          }
          break;
      }
    }
  };
}

const cache = new Map();

function loadTheme(id: SoundTheme) {
  let theme = cache.get(id);
  if (theme == null) {
    cache.set(id, (theme = loadTheme0(id)));
  }
  return theme;
}

function loadTheme0(id: SoundTheme) {
  switch (id) {
    case SoundTheme.MECHANICAL1:
      return new Theme(mechanical1);
    case SoundTheme.MECHANICAL2:
      return new Theme(mechanical2);
    case SoundTheme.TYPEWRITER1:
      return new Theme(typewriter1);
    case SoundTheme.TYPEWRITER2:
      return new Theme(typewriter2);
    case SoundTheme.PIANO:
      return new Theme(piano);
    default:
      return new Theme(defaultTheme);
  }
}
