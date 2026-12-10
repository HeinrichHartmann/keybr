import { KeyboardProvider } from "@keybr/keyboard";
import { KeyboardAppearanceSettings } from "@keybr/page-practice";
import { ScreenFrame } from "@keybr/pages-shared";
import { useSettings } from "@keybr/settings";
import { CaretShapeStyle, Font, textDisplayProps } from "@keybr/textinput";
import {
  FontSizePicker,
  SoundSettings,
  TextAppearanceSettings,
} from "@keybr/textinput-ui";
import { COLORS, SPECTRAL, useTheme } from "@keybr/themes";
import { Button, DialogContext } from "@keybr/widget";
import { lazy, Suspense, useEffect, useRef } from "react";
import { useIntl } from "react-intl";
import { type Section } from "./AppearanceNav.tsx";
import * as styles from "./AppearancePage.module.less";
import { FontPicker, useTypingFontContext } from "./FontMenu.tsx";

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
        toolbar={<Button label={de ? "Fertig" : "Done"} onClick={close} />}
      >
        <KeyboardProvider>
          {section === "custom" && (
            <DialogContext.Provider
              value={{ closeDialog: () => show("themes") }}
            >
              <Suspense>
                <ThemeDesigner />
              </Suspense>
            </DialogContext.Provider>
          )}
          {section === "themes" && (
            <ThemeGallery onDesign={() => show("custom")} />
          )}
          {section === "text" && (
            <TextAppearanceSettings
              fontPicker={
                <div className={styles.font}>
                  <FontPicker />
                  <FontSizePicker />
                </div>
              }
            />
          )}
          {section === "keyboard" && <KeyboardAppearanceSettings />}
          {section === "sound" && <SoundSettings />}
        </KeyboardProvider>
      </ScreenFrame>
    </div>
  );
}

function ThemeGallery({ onDesign }: { onDesign: () => void }) {
  const de = useIntl().locale.startsWith("de");
  const { color, switchColor } = useTheme();
  const fonts = useTypingFontContext();
  const { settings } = useSettings();
  function preset(id: string) {
    const coffee = id === "coffee";
    return {
      font: Font.find(
        fonts.fonts,
        coffee
          ? Font.ALL.get(
              `${SPECTRAL.family}-${SPECTRAL.weight}-${SPECTRAL.style}`,
            )
          : Font.default,
      ),
      caret: coffee ? CaretShapeStyle.Line : CaretShapeStyle.Underline,
    };
  }
  function apply(id: string) {
    switchColor(id);
    if (id === "custom") {
      onDesign();
    } else {
      const { font, caret } = preset(id);
      fonts.selectBuiltin(
        font.id,
        settings.set(textDisplayProps.caretShapeStyle, caret),
      );
    }
  }
  const { font, caret } = preset(color);
  const modified =
    color !== "custom" &&
    (fonts.selectedId !== font.id ||
      settings.get(textDisplayProps.caretShapeStyle) !== caret);
  return (
    <>
      <p aria-live="polite">
        <strong>{COLORS.find(color).name}</strong>
        {modified && (
          <>
            {" "}
            · {de ? "Angepasst" : "Customized"}{" "}
            <button type="button" onClick={() => apply(color)}>
              {de ? "Design wiederherstellen" : "Restore preset"}
            </button>
          </>
        )}
      </p>
      <div className={styles.gallery}>
        {[...COLORS].map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === color}
            aria-label={name}
            className={styles.card}
            onClick={() => apply(id)}
          >
            <span
              className={styles.sample}
              data-preview={id}
              style={preset(id).font.cssProperties}
              aria-hidden="true"
            >
              {de ? "Wort für Wort" : "Word by word"}
              <i />
            </span>
            <strong>{name}</strong>
          </button>
        ))}
      </div>
    </>
  );
}
