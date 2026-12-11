import { matchingProps, practiceMatching } from "@keybr/lesson";
import { names } from "@keybr/lesson-ui";
import { AppearanceToolContext, ToolbarPicker } from "@keybr/pages-shared";
import { useSettings } from "@keybr/settings";
import { PlaySounds, soundProps, SoundTheme } from "@keybr/textinput-sounds";
import { FontSizePicker } from "@keybr/textinput-ui";
import { Icon, IconButton, useView } from "@keybr/widget";
import {
  mdiChartBar,
  mdiCog,
  mdiComma,
  mdiFormatLetterCaseLower,
  mdiHelpCircleOutline,
  mdiKeyboardOutline,
  mdiRestart,
  mdiSkipNext,
  mdiSkipPrevious,
  mdiTextBoxSearchOutline,
  mdiVolumeHigh,
  mdiVolumeOff,
} from "@mdi/js";
import { useContext } from "react";
import { useIntl } from "react-intl";
import { views } from "../views.tsx";
import * as styles from "./Controls.module.less";
import { PracticeFrameContext } from "./frame.ts";
import {
  hasKeyboard,
  hasStatistics,
  practiceView,
  type View,
} from "./keyboard-visibility.tsx";
import { WordCountDial } from "./WordCountDial.tsx";

const labels = {
  en: {
    toolbar: "Practice toolbar",
    previous: "Previous passage",
    keyboard: "Keyboard",
    statistics: "Statistics",
    focusBand: "Word focus band",
    skipPunctuation: "Skip punctuation",
    acceptLowercase: "Accept lowercase for capital letters",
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
    previous: "Vorheriger Abschnitt",
    keyboard: "Tastatur",
    statistics: "Statistik",
    focusBand: "Wortfokus",
    skipPunctuation: "Satzzeichen überspringen",
    acceptLowercase: "Kleinbuchstaben statt Großbuchstaben akzeptieren",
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
  focusBand,
  onToggleFocusBand,
  onResumeTyping,
  onResetLesson,
  onPreviousLesson,
  onSkipLesson,
  onHelp,
}: {
  view: View;
  onChangeView: (view: View) => void;
  focusBand: boolean;
  onToggleFocusBand: () => void;
  onResumeTyping: () => void;
  onResetLesson: () => void;
  onPreviousLesson: (() => void) | null;
  onSkipLesson: () => void;
  onHelp: () => void;
}) {
  const { locale, formatMessage } = useIntl();
  const s = locale.startsWith("de") ? labels.de : labels.en;
  const de = locale.startsWith("de");
  const { setView } = useView(views);
  const frame = useContext(PracticeFrameContext);
  const appearance = useContext(AppearanceToolContext);
  const { settings, updateSettings } = useSettings();
  const mode = settings.get(soundProps.playSounds);
  const matching = practiceMatching(settings);
  return (
    <div
      id={names.controls}
      role="toolbar"
      aria-label={s.toolbar}
      className={styles.controls}
      onChange={(event) => {
        if (
          event.target instanceof HTMLSelectElement &&
          event.currentTarget.contains(event.target)
        ) {
          onResumeTyping();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.stopPropagation();
      }}
    >
      <div className={styles.group}>
        <IconButton
          title={
            de
              ? "Bildschirmtastatur ein- oder ausblenden."
              : "Show or hide the on-screen keyboard."
          }
          aria-label={s.keyboard}
          aria-pressed={hasKeyboard(view)}
          icon={<Icon shape={mdiKeyboardOutline} />}
          onClick={() =>
            onChangeView(practiceView(!hasKeyboard(view), hasStatistics(view)))
          }
        />
        <IconButton
          title={
            de
              ? "Übungsstatistik ein- oder ausblenden."
              : "Show or hide practice metrics."
          }
          aria-label={s.statistics}
          aria-pressed={hasStatistics(view)}
          icon={<Icon shape={mdiChartBar} />}
          onClick={() =>
            onChangeView(practiceView(hasKeyboard(view), !hasStatistics(view)))
          }
        />
        {appearance?.handsFree}
        <IconButton
          title={
            de
              ? "Das aktuelle Wort in einer eigenen Zeile hervorheben."
              : "Highlight the current word in a separate reading strip."
          }
          aria-label={s.focusBand}
          aria-pressed={focusBand}
          icon={<Icon shape={mdiTextBoxSearchOutline} />}
          onClick={onToggleFocusBand}
        />
      </div>
      {frame.toolbar}
      <div className={styles.group}>
        {(["skipPunctuation", "acceptLowercase"] as const).map((key) => (
          <IconButton
            key={key}
            title={
              key === "skipPunctuation"
                ? de
                  ? "Satzzeichen und Text in Klammern beim Tippen überspringen."
                  : "Skip punctuation and parenthetical notes without hiding them."
                : de
                  ? "Für Großbuchstaben auch Kleinbuchstaben annehmen."
                  : "Accept lowercase input without changing the displayed capitals."
            }
            aria-label={s[key]}
            aria-pressed={matching[key]}
            icon={
              <Icon
                shape={
                  key === "skipPunctuation"
                    ? mdiComma
                    : mdiFormatLetterCaseLower
                }
              />
            }
            onClick={() => {
              updateSettings(settings.set(matchingProps[key], !matching[key]));
              onResumeTyping();
            }}
          />
        ))}
      </div>
      <div className={styles.group}>
        {frame.fontPicker}
        <FontSizePicker />
      </div>
      <WordCountDial />
      <ToolbarPicker
        label={s.sound}
        help={
          de
            ? "Tastaturklänge auswählen oder ausschalten."
            : "Choose keyboard sounds or turn them off."
        }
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
        {appearance == null && (
          <IconButton
            icon={<Icon shape={mdiCog} />}
            title={formatMessage({
              id: "practice.widget.settings.description",
              defaultMessage:
                "Change lesson settings, configure language, keyboard layout, etc.",
            })}
            onClick={() => setView("settings")}
          />
        )}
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
          title={
            onPreviousLesson
              ? de
                ? "Zum vorherigen Abschnitt wechseln."
                : "Go back to the previous passage."
              : de
                ? "Kein vorheriger Abschnitt."
                : "No previous passage."
          }
          aria-label={s.previous}
          icon={<Icon shape={mdiSkipPrevious} />}
          disabled={!onPreviousLesson}
          onClick={onPreviousLesson ?? undefined}
        />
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
      {appearance && (
        <div className={styles.appearance}>
          {appearance.picker}
          {appearance.settings}
        </div>
      )}
    </div>
  );
}
