import {
  onOff,
  useCommandList,
  useCommands,
  useExecute,
} from "@keybr/commands";
import { matchingProps, practiceMatching } from "@keybr/lesson";
import { names } from "@keybr/lesson-ui";
import { AppearanceToolContext } from "@keybr/pages-shared";
import { useSettings } from "@keybr/settings";
import { HardMode, hardModeProp } from "@keybr/textinput";
import { PlaySounds, soundProps } from "@keybr/textinput-sounds";
import { FontSizePicker } from "@keybr/textinput-ui";
import { Icon, IconButton, useView } from "@keybr/widget";
import {
  mdiChartBar,
  mdiCog,
  mdiComma,
  mdiDice5Outline,
  mdiFormatLetterCaseLower,
  mdiFormatLetterCaseUpper,
  mdiKeyboardOutline,
  mdiRepeat,
  mdiRepeatOff,
  mdiRepeatOnce,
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
    hardMode: [
      "Hard mode off. Click to retry the word on error.",
      "Retry word on error. Click to retry the lesson.",
      "Retry lesson on error. Click to turn hard mode off.",
    ],
    sound: "Keyboard sounds",
  },
  de: {
    toolbar: "Übungswerkzeuge",
    previous: "Vorheriger Abschnitt",
    keyboard: "Tastatur",
    statistics: "Statistik",
    focusBand: "Wortfokus",
    skipPunctuation: "Satzzeichen überspringen",
    acceptLowercase: "Kleinbuchstaben statt Großbuchstaben akzeptieren",
    hardMode: [
      "Fehlermodus aus. Klicken, um das Wort bei Fehlern zu wiederholen.",
      "Wort bei Fehlern wiederholen. Klicken für die ganze Lektion.",
      "Lektion bei Fehlern wiederholen. Klicken zum Ausschalten.",
    ],
    sound: "Tastaturklänge",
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
}: {
  view: View;
  onChangeView: (view: View) => void;
  focusBand: boolean;
  onToggleFocusBand: () => void;
  onResumeTyping: () => void;
  onResetLesson: () => void;
  onPreviousLesson: (() => void) | null;
  onSkipLesson: () => void;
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
  const hardMode = settings.get(hardModeProp);
  const letterCases = ["exact", "lowercase", "capitals"];
  const letterCase = matching.showCapitals
    ? "capitals"
    : matching.acceptLowercase
      ? "lowercase"
      : "exact";
  const hardModes = ["off", "word", "lesson"];
  const setKeyboard = (on: boolean) =>
    onChangeView(practiceView(on, hasStatistics(view)));
  const setStatistics = (on: boolean) =>
    onChangeView(practiceView(hasKeyboard(view), on));
  const setSkipPunctuation = (on: boolean) => {
    updateSettings(settings.set(matchingProps.skipPunctuation, on));
    onResumeTyping();
  };
  const setLetterCase = (value: string) => {
    if (!letterCases.includes(value)) return;
    updateSettings(
      settings
        .set(matchingProps.acceptLowercase, value !== "exact")
        .set(matchingProps.showCapitals, value === "capitals"),
    );
    onResumeTyping();
  };
  const setHardMode = (value: string) => {
    const index = hardModes.indexOf(value);
    if (index < 0) return;
    updateSettings(
      settings.set(
        hardModeProp,
        [HardMode.Off, HardMode.Word, HardMode.Lesson][index],
      ),
    );
    onResumeTyping();
  };
  const setSound = (on: boolean) => {
    if (on === (mode !== PlaySounds.None)) return;
    updateSettings(
      on
        ? settings.set(
            soundProps.playSounds,
            settings.get(soundProps.unmutedMode),
          )
        : settings
            .set(soundProps.unmutedMode, mode)
            .set(soundProps.playSounds, PlaySounds.None),
    );
    onResumeTyping();
  };
  const execute = useExecute();
  const list = useCommandList();
  const available = (name: string) => list.some((c) => c.name === name);
  const random = list.find((c) => c.name === "random-verse");
  useCommands([
    {
      name: "restart-lesson",
      leader: "lr",
      description: de
        ? "Aktuelle Lektion neu starten"
        : "Restart the current lesson",
      keys: ["Ctrl+R"],
      run: onResetLesson,
    },
    {
      name: "previous-passage",
      leader: "np",
      description: de ? "Vorheriger Abschnitt" : "Go to the previous passage",
      keys: ["Ctrl+Comma"],
      enabled: onPreviousLesson != null,
      run: () => onPreviousLesson?.(),
    },
    {
      name: "next-passage",
      leader: "nn",
      description: de ? "Nächster Abschnitt" : "Skip to the next passage",
      keys: ["Ctrl+Period"],
      run: onSkipLesson,
    },
    // Modes are set to a value. The toggle and cycle commands only serve the
    // toolbar buttons and are not offered in Ctrl+P or the leader menu.
    {
      name: "set-keyboard",
      leader: "sk",
      description: de ? "Bildschirmtastatur" : "On-screen keyboard",
      argument: onOff(hasKeyboard(view)),
      run: (value) => value && setKeyboard(value === "on"),
    },
    {
      name: "set-statistics",
      leader: "ss",
      description: de ? "Übungsstatistik" : "Practice metrics",
      argument: onOff(hasStatistics(view)),
      run: (value) => value && setStatistics(value === "on"),
    },
    {
      name: "set-focus-band",
      leader: "sf",
      description: de ? "Wortfokus" : "Word focus band",
      argument: onOff(focusBand),
      run: (value) => {
        if (value && (value === "on") !== focusBand) onToggleFocusBand();
      },
    },
    {
      name: "set-skip-punctuation",
      leader: "sp",
      description: de ? "Satzzeichen überspringen" : "Skip punctuation",
      argument: onOff(matching.skipPunctuation),
      run: (value) => value && setSkipPunctuation(value === "on"),
    },
    {
      name: "set-letter-case",
      leader: "sc",
      description: de ? "Groß- und Kleinschreibung" : "Letter case",
      argument: {
        label: "exact|lowercase|capitals",
        values: () => letterCases,
        current: letterCase,
      },
      run: (value) => value && setLetterCase(value),
    },
    {
      name: "set-hard-mode",
      leader: "sh",
      description: de ? "Fehlermodus" : "Hard mode",
      argument: {
        label: "off|word|lesson",
        values: () => hardModes,
        current: hardModes[hardMode],
        letters: "owl",
      },
      run: (value) => value && setHardMode(value),
    },
    {
      name: "set-sound",
      leader: "sm",
      description: de ? "Tastaturklänge" : "Keyboard sounds",
      argument: onOff(mode !== PlaySounds.None),
      run: (value) => value && setSound(value === "on"),
    },
    {
      name: "toggle-keyboard",
      hidden: true,
      description: de
        ? "Bildschirmtastatur ein- oder ausblenden"
        : "Show or hide the on-screen keyboard",
      run: () => setKeyboard(!hasKeyboard(view)),
    },
    {
      name: "toggle-statistics",
      hidden: true,
      description: de
        ? "Übungsstatistik ein- oder ausblenden"
        : "Show or hide practice metrics",
      run: () => setStatistics(!hasStatistics(view)),
    },
    {
      name: "toggle-focus-band",
      hidden: true,
      description: de
        ? "Das aktuelle Wort in einer eigenen Zeile hervorheben"
        : "Highlight the current word in a reading strip",
      run: onToggleFocusBand,
    },
    {
      name: "toggle-skip-punctuation",
      hidden: true,
      description: de
        ? "Satzzeichen beim Tippen überspringen"
        : "Skip punctuation and parenthetical notes",
      run: () => setSkipPunctuation(!matching.skipPunctuation),
    },
    {
      name: "cycle-letter-case",
      hidden: true,
      description: de
        ? "Originalschreibung → Kleinbuchstaben erlaubt → Großbuchstaben"
        : "Exact case → accept lowercase → show all capitals",
      run: () =>
        setLetterCase(
          letterCases[
            (letterCases.indexOf(letterCase) + 1) % letterCases.length
          ],
        ),
    },
    {
      name: "cycle-hard-mode",
      hidden: true,
      description: de
        ? "Fehlermodus: aus → Wort wiederholen → Lektion wiederholen"
        : "Hard mode: off → retry word → retry lesson",
      run: () => setHardMode(hardModes[(hardMode + 1) % hardModes.length]),
    },
    {
      name: "toggle-sound",
      hidden: true,
      description: de
        ? "Tastaturklänge ein- oder ausschalten"
        : "Toggle keyboard sounds",
      run: () => setSound(mode === PlaySounds.None),
    },
    {
      name: "open-lesson-settings",
      leader: "os",
      description: de
        ? "Lektionseinstellungen öffnen"
        : "Open the lesson settings",
      enabled: appearance == null,
      keepFocus: true,
      run: () => setView("settings"),
    },
  ]);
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
          onClick={() => execute("toggle-keyboard")}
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
          onClick={() => execute("toggle-statistics")}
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
          onClick={() => execute("toggle-focus-band")}
        />
      </div>
      {frame.toolbar}
      <div className={styles.group} data-guide-target="modes">
        <IconButton
          title={
            de
              ? "Satzzeichen und Text in Klammern beim Tippen überspringen."
              : "Skip punctuation and parenthetical notes without hiding them."
          }
          aria-label={s.skipPunctuation}
          aria-pressed={matching.skipPunctuation}
          icon={<Icon shape={mdiComma} />}
          onClick={() => execute("toggle-skip-punctuation")}
        />
        <IconButton
          title={
            matching.showCapitals
              ? de
                ? "Nur Großbuchstaben. Klicken für Originalschreibung."
                : "Showing capitals. Click to restore exact case."
              : matching.acceptLowercase
                ? de
                  ? "Kleinbuchstaben erlaubt. Klicken für Anzeige in Großbuchstaben."
                  : "Lowercase accepted. Click to show all capitals."
                : de
                  ? "Originalschreibung. Klicken, um Kleinbuchstaben zu erlauben."
                  : "Exact case. Click to accept lowercase."
          }
          aria-label={
            matching.showCapitals
              ? de
                ? "Alles in Großbuchstaben anzeigen"
                : "Show all capitals"
              : s.acceptLowercase
          }
          data-capitals={matching.showCapitals || undefined}
          aria-pressed={matching.acceptLowercase}
          icon={
            <Icon
              shape={
                matching.showCapitals
                  ? mdiFormatLetterCaseUpper
                  : mdiFormatLetterCaseLower
              }
            />
          }
          onClick={() => execute("cycle-letter-case")}
        />
        <IconButton
          title={s.hardMode[hardMode]}
          aria-label={s.hardMode[hardMode]}
          aria-pressed={hardMode !== HardMode.Off}
          icon={
            <Icon shape={[mdiRepeatOff, mdiRepeatOnce, mdiRepeat][hardMode]} />
          }
          onClick={() => execute("cycle-hard-mode")}
        />
      </div>
      <div className={styles.group}>
        {frame.fontPicker}
        <FontSizePicker />
      </div>
      <WordCountDial />
      <div className={styles.group}>
        <IconButton
          title={
            de
              ? "Tastaturklänge ein- oder ausschalten."
              : "Toggle keyboard sounds."
          }
          aria-label={s.sound}
          aria-pressed={mode !== PlaySounds.None}
          icon={
            <Icon
              shape={mode === PlaySounds.None ? mdiVolumeOff : mdiVolumeHigh}
            />
          }
          onClick={() => execute("toggle-sound")}
        />
        {appearance == null && (
          <IconButton
            icon={<Icon shape={mdiCog} />}
            title={formatMessage({
              id: "practice.widget.settings.description",
              defaultMessage:
                "Change lesson settings, configure language, keyboard layout, etc.",
            })}
            onClick={() => execute("open-lesson-settings")}
          />
        )}
      </div>
      {frame.navigation && (
        <div className={styles.navigation}>{frame.navigation}</div>
      )}
      <div className={styles.actions}>
        <IconButton
          title={
            onPreviousLesson
              ? de
                ? "Zum vorherigen Abschnitt wechseln (←)."
                : "Go back to the previous passage (←)."
              : de
                ? "Kein vorheriger Abschnitt."
                : "No previous passage."
          }
          aria-label={s.previous}
          aria-keyshortcuts="ArrowLeft"
          icon={<Icon shape={mdiSkipPrevious} />}
          disabled={!onPreviousLesson}
          onClick={() => execute("previous-passage")}
        />
        <IconButton
          icon={<Icon shape={mdiRestart} />}
          aria-keyshortcuts="Escape"
          title={
            de
              ? "Aktuelle Lektion neu starten (Esc)."
              : "Reset the current lesson (Esc)."
          }
          onClick={() => execute("restart-lesson")}
        />
        <IconButton
          icon={<Icon shape={mdiSkipNext} />}
          aria-keyshortcuts="ArrowRight"
          title={
            de
              ? "Zum nächsten Abschnitt wechseln (→)."
              : "Skip to the next passage (→)."
          }
          onClick={() => execute("next-passage")}
        />
        {available("random-verse") && (
          <IconButton
            icon={<Icon shape={mdiDice5Outline} />}
            title={random?.description}
            aria-label={random?.description}
            onClick={() => execute("random-verse")}
          />
        )}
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
