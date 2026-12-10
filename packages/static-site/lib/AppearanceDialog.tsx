import { KeyboardProvider } from "@keybr/keyboard";
import { KeyboardAppearanceSettings } from "@keybr/page-practice";
import { useSettings } from "@keybr/settings";
import { CaretShapeStyle, Font, textDisplayProps } from "@keybr/textinput";
import {
  FontSizePicker,
  SoundSettings,
  TextAppearanceSettings,
} from "@keybr/textinput-ui";
import { COLORS, SPECTRAL, useTheme } from "@keybr/themes";
import {
  DialogContext,
  PortalTargetContext,
  Tab,
  TabList,
} from "@keybr/widget";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import * as styles from "./AppearanceDialog.module.less";
import { FontPicker, useTypingFontContext } from "./FontMenu.tsx";

const ThemeDesigner = lazy(() => import("./upstream/LazyThemeDesigner.tsx"));

export default function AppearanceDialog({
  title,
  close,
}: {
  title: string;
  close: () => void;
}) {
  const de = useIntl().locale.startsWith("de");
  const ref = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  const [tab, select] = useState(0);
  const [design, setDesign] = useState(false);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="appearance-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <header className={styles.header}>
        <h2 id="appearance-title">{title}</h2>
        <button type="button" onClick={close}>
          {de ? "Fertig" : "Done"}
        </button>
      </header>
      <div ref={setTarget} />
      <PortalTargetContext.Provider value={target}>
        <KeyboardProvider>
          {design ? (
            <DialogContext.Provider
              value={{ closeDialog: () => setDesign(false) }}
            >
              <Suspense>
                <ThemeDesigner />
              </Suspense>
            </DialogContext.Provider>
          ) : (
            <TabList selectedIndex={tab} onSelect={select}>
              <Tab label={de ? "Designs" : "Themes"}>
                <ThemeGallery onDesign={() => setDesign(true)} />
              </Tab>
              <Tab label="Text">
                <TextAppearanceSettings
                  fontPicker={
                    <div className={styles.font}>
                      <FontPicker />
                      <FontSizePicker />
                    </div>
                  }
                />
              </Tab>
              <Tab label={de ? "Tastatur" : "Keyboard"}>
                <KeyboardAppearanceSettings />
              </Tab>
              <Tab label={de ? "Klänge" : "Sound"}>
                <SoundSettings />
              </Tab>
            </TabList>
          )}
        </KeyboardProvider>
      </PortalTargetContext.Provider>
    </dialog>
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
