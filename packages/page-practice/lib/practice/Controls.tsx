import { names } from "@keybr/lesson-ui";
import { ToolbarPicker } from "@keybr/pages-shared";
import { useSettings } from "@keybr/settings";
import { PlaySounds, soundProps, SoundTheme } from "@keybr/textinput-sounds";
import { Icon, IconButton, useView } from "@keybr/widget";
import {
  mdiCog,
  mdiHelpCircleOutline,
  mdiRestart,
  mdiSkipNext,
  mdiVolumeHigh,
  mdiVolumeOff,
} from "@mdi/js";
import { useContext } from "react";
import { useIntl } from "react-intl";
import { views } from "../views.tsx";
import * as styles from "./Controls.module.less";
import { PracticeFrameContext } from "./frame.ts";
import { View } from "./keyboard-visibility.tsx";
import { FontSize } from "./toolbar-settings.ts";
import { WordCountDial } from "./WordCountDial.tsx";

const labels = {
  en: {
    toolbar: "Practice toolbar",
    view: "View",
    normal: "Keyboard",
    compact: "Metrics",
    bare: "Text only",
    size: "Font size",
    auto: "Auto",
    sound: "Keyboard sounds",
    mode: "Playback",
    theme: "Sound theme",
    off: "Off",
    keys: "Keys",
    errors: "Errors",
    all: "Keys and errors",
  },
  de: {
    toolbar: "Übungswerkzeuge",
    view: "Ansicht",
    normal: "Tastatur",
    compact: "Kennzahlen",
    bare: "Nur Text",
    size: "Schriftgröße",
    auto: "Automatisch",
    sound: "Tastaturklänge",
    mode: "Wiedergabe",
    theme: "Klangprofil",
    off: "Aus",
    keys: "Tasten",
    errors: "Fehler",
    all: "Tasten und Fehler",
  },
};

export function Controls({
  view,
  onChangeView,
  fontSize,
  onSize,
  onResetLesson,
  onSkipLesson,
  onHelp,
}: {
  view: View;
  onChangeView: (view: View) => void;
  fontSize: FontSize;
  onSize: (size: FontSize) => void;
  onResetLesson: () => void;
  onSkipLesson: () => void;
  onHelp: () => void;
}) {
  const { locale, formatMessage } = useIntl();
  const s = locale.startsWith("de") ? labels.de : labels.en;
  const { setView } = useView(views);
  const frame = useContext(PracticeFrameContext);
  const { settings, updateSettings } = useSettings();
  const mode = settings.get(soundProps.playSounds);
  return (
    <div
      id={names.controls}
      role="toolbar"
      aria-label={s.toolbar}
      className={styles.controls}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.stopPropagation();
      }}
    >
      {frame.toolbar}
      <select
        aria-label={s.view}
        title={s.view}
        value={view}
        onChange={(e) => onChangeView(Number(e.currentTarget.value))}
      >
        <option value={View.Normal}>{s.normal}</option>
        <option value={View.Compact}>{s.compact}</option>
        <option value={View.Bare}>{s.bare}</option>
      </select>
      <div className={styles.group}>
        {frame.fontPicker}
        <select
          aria-label={s.size}
          title={s.size}
          value={fontSize}
          onChange={(e) => onSize(Number(e.currentTarget.value))}
        >
          {[FontSize.Auto, FontSize.S, FontSize.M, FontSize.L, FontSize.XL].map(
            (size) => (
              <option key={size} value={size}>
                {size === FontSize.Auto ? s.auto : FontSize[size]}
              </option>
            ),
          )}
        </select>
      </div>
      <WordCountDial />
      <ToolbarPicker
        label={s.sound}
        icon={mode === PlaySounds.None ? mdiVolumeOff : mdiVolumeHigh}
      >
        {() => (
          <div className={styles.panel}>
            <label>
              {s.mode}
              <select
                value={mode}
                onChange={(e) =>
                  updateSettings(
                    settings.set(
                      soundProps.playSounds,
                      Number(e.currentTarget.value),
                    ),
                  )
                }
              >
                <option value={PlaySounds.None}>{s.off}</option>
                <option value={PlaySounds.KeysOnly}>{s.keys}</option>
                <option value={PlaySounds.ErrorsOnly}>{s.errors}</option>
                <option value={PlaySounds.All}>{s.all}</option>
              </select>
            </label>
            <label>
              {s.theme}
              <select
                disabled={mode === PlaySounds.None}
                value={settings.get(soundProps.soundTheme).id}
                onChange={(e) =>
                  updateSettings(
                    settings.set(
                      soundProps.soundTheme,
                      SoundTheme.ALL.get(e.currentTarget.value),
                    ),
                  )
                }
              >
                {SoundTheme.ALL.map((theme) => (
                  <option key={theme.id} value={theme.id}>
                    {theme.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </ToolbarPicker>
      <div className={styles.group}>
        <IconButton
          icon={<Icon shape={mdiCog} />}
          title={formatMessage({
            id: "practice.widget.settings.description",
            defaultMessage:
              "Change lesson settings, configure language, keyboard layout, etc.",
          })}
          onClick={() => setView("settings")}
        />
        <IconButton
          icon={<Icon shape={mdiHelpCircleOutline} />}
          title={formatMessage({
            id: "practice.widget.showTour.description",
            defaultMessage: "Show a guided tour with help slides.",
          })}
          onClick={onHelp}
        />
      </div>
      <div className={styles.actions}>
        <IconButton
          icon={<Icon shape={mdiRestart} />}
          title={formatMessage({
            id: "practice.widget.resetLesson.description",
            defaultMessage: "Reset the current lesson (Ctrl + Left Arrow).",
          })}
          onClick={onResetLesson}
        />
        <IconButton
          icon={<Icon shape={mdiSkipNext} />}
          title={formatMessage({
            id: "practice.widget.skipLesson.description",
            defaultMessage: "Skip the current lesson (Ctrl + Right Arrow).",
          })}
          onClick={onSkipLesson}
        />
      </div>
    </div>
  );
}
