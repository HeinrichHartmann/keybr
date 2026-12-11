import { KeyboardProvider } from "@keybr/keyboard";
import {
  KeyboardAppearanceSettings,
  PracticePassage,
} from "@keybr/page-practice";
import { ScreenFrame } from "@keybr/pages-shared";
import { useSettings } from "@keybr/settings";
import {
  Font,
  Impression,
  textDisplayProps,
  TextInput,
  toTextDisplaySettings,
  toTextInputSettings,
} from "@keybr/textinput";
import { useSoundPlayer } from "@keybr/textinput-sounds";
import {
  FontSizePicker,
  SoundSettings,
  TextAppearanceSettings,
} from "@keybr/textinput-ui";
import { COLORS, useTheme } from "@keybr/themes";
import { Button, DialogContext } from "@keybr/widget";
import { lazy, Suspense, useEffect, useReducer, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { type Section } from "./AppearanceNav.tsx";
import * as styles from "./AppearancePage.module.less";
import { useAppearance } from "./AppearanceWorkspace.tsx";
import { FontPicker, useTypingFontContext } from "./FontMenu.tsx";
import { preset } from "./theme-presets.ts";

const ThemeDesigner = lazy(() => import("./upstream/LazyThemeDesigner.tsx"));

export default function AppearancePage({
  title,
  close,
  section,
  show,
}: {
  title: string;
  close: () => void;
  section: Section;
  show: (section: Section) => void;
}) {
  const de = useIntl().locale.startsWith("de");
  const heading = useRef<HTMLSpanElement>(null);
  const { workspace, select } = useAppearance();
  useEffect(() => {
    if (section === "custom" && !workspace.custom) select("custom");
  }, [section, workspace.custom, select]);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <div className={styles.page} data-appearance="">
      <ScreenFrame
        title={
          <span ref={heading} tabIndex={-1}>
            {title}
          </span>
        }
        toolbar={
          <Button
            label={de ? "Fertig" : "Done"}
            title={de ? "Darstellung schließen." : "Close appearance settings."}
            onClick={close}
          />
        }
      >
        <KeyboardProvider>
          {section === "themes" && (
            <ThemeGallery onDesign={() => show("custom")} />
          )}
          {section === "custom" && workspace.custom && (
            <>
              <h2>
                {de ? "Eigenes Design" : "Custom"} ·{" "}
                {de ? "Vorlage" : "Based on"}{" "}
                {COLORS.find(workspace.draft!.base).name}
              </h2>
              <PassagePreview />
              <TextAppearanceSettings
                fontPicker={
                  <div className={styles.font}>
                    <FontPicker />
                    <FontSizePicker />
                  </div>
                }
              />
              <InkControls />
              <h3>{de ? "Tastatur" : "Keyboard"}</h3>
              <KeyboardAppearanceSettings />
              <h3>{de ? "Klang" : "Sound"}</h3>
              <SoundSettings />
              <h3>{de ? "Farben" : "Colors"}</h3>
              <DialogContext.Provider
                value={{ closeDialog: () => show("themes") }}
              >
                <Suspense>
                  <ThemeDesigner />
                </Suspense>
              </DialogContext.Provider>
            </>
          )}
        </KeyboardProvider>
      </ScreenFrame>
    </div>
  );
}

function InkControls() {
  const de = useIntl().locale.startsWith("de");
  const { settings, updateSettings } = useSettings();
  return (
    <div className={styles.font}>
      <label>
        {de ? "Ungetippte Zeichen" : "Untyped letters"}{" "}
        <select
          value={
            settings.get(textDisplayProps.outlineGuides) ? "outline" : "filled"
          }
          onChange={(e) =>
            updateSettings(
              settings.set(
                textDisplayProps.outlineGuides,
                e.currentTarget.value === "outline",
              ),
            )
          }
        >
          <option value="filled">{de ? "Gefüllt" : "Filled"}</option>
          <option value="outline">
            {de ? "Haarlinie" : "Hairline outline"}
          </option>
        </select>
      </label>
      <label>
        {de ? "Prägung" : "Impression"}{" "}
        <select
          value={settings.get(textDisplayProps.impression)}
          onChange={(e) =>
            updateSettings(
              settings.set(
                textDisplayProps.impression,
                Number(e.currentTarget.value),
              ),
            )
          }
        >
          <option value={Impression.Off}>{de ? "Aus" : "Off"}</option>
          <option value={Impression.Subtle}>{de ? "Dezent" : "Subtle"}</option>
          <option value={Impression.Strong}>{de ? "Stark" : "Strong"}</option>
        </select>
      </label>
    </div>
  );
}

function ThemeGallery({ onDesign }: { onDesign: () => void }) {
  const de = useIntl().locale.startsWith("de");
  const { color } = useTheme();
  const fonts = useTypingFontContext();
  const { workspace, select, customize } = useAppearance();
  const active = workspace.custom ? "custom" : color;
  return (
    <>
      <div className={styles.selection}>
        <strong aria-live="polite">
          {workspace.custom
            ? `Custom · ${de ? "Vorlage" : "Based on"} ${COLORS.find(workspace.draft!.base).name}`
            : COLORS.find(color).name}
        </strong>
        <button
          className={styles.customize}
          type="button"
          onClick={() => {
            customize();
            onDesign();
          }}
        >
          {workspace.custom
            ? de
              ? "Bearbeiten"
              : "Edit Custom"
            : de
              ? "Anpassen"
              : "Customize"}
        </button>
      </div>
      <div className={styles.gallery}>
        {[...COLORS]
          .filter(({ id }) => id !== "custom")
          .map(({ id, name }) => {
            const settings = preset(id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={id === active}
                aria-label={name}
                className={styles.card}
                onClick={() => select(id)}
              >
                <span
                  className={styles.sample}
                  data-preview={id}
                  style={{
                    ...Font.find(
                      fonts.fonts,
                      settings.get(textDisplayProps.font),
                    ).cssProperties,
                    ...(settings.get(textDisplayProps.boldInk) && {
                      fontWeight: 700,
                    }),
                  }}
                  aria-hidden="true"
                >
                  {de ? "Wort für Wort" : "Word by word"}
                  <i />
                </span>
                <strong>{name}</strong>
              </button>
            );
          })}
      </div>
      <PassagePreview />
    </>
  );
}

function PassagePreview() {
  const de = useIntl().locale.startsWith("de");
  const { settings } = useSettings();
  const display = toTextDisplaySettings(settings);
  const text =
    (de
      ? "Franz jagt im komplett verwahrlosten Taxi quer durch Bayern. "
      : "The quick brown fox jumps over the lazy dog. ") +
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit.";
  const font = useTypingFontContext();
  return (
    <figure className={styles.specimen}>
      <figcaption>
        {de ? "Schriftprobe" : "Typing preview"} ·{" "}
        {font.selectedId.startsWith("remote:")
          ? font.selectedId.slice(7)
          : display.font.name}
      </figcaption>
      <SamplePassage key={text} text={text} />
    </figure>
  );
}

function SamplePassage({ text }: { text: string }) {
  const { settings } = useSettings();
  const play = useSoundPlayer();
  const [input] = useState(
    () => new TextInput(text, toTextInputSettings(settings)),
  );
  const [, redraw] = useReducer((n) => n + 1, 0);
  return (
    <PracticePassage
      preview={true}
      settings={toTextDisplaySettings(settings)}
      lines={input.lines}
      onInput={(event) => {
        if (input.completed) input.reset();
        play(input.onInput(event), event.codePoint);
        redraw();
      }}
    />
  );
}
