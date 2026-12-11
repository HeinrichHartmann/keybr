import { KeyboardOptions } from "@keybr/keyboard";
import { ToolbarPicker } from "@keybr/pages-shared";
import { type Settings, useSettings } from "@keybr/settings";
import { Font, textDisplayProps } from "@keybr/textinput";
import * as textLinesStyles from "@keybr/textinput-ui/lib/TextLines.module.less";
import { ensureVisible, Icon, IconButton } from "@keybr/widget";
import { mdiFormatBold, mdiFormatFont } from "@mdi/js";
import { clsx } from "clsx";
import {
  createContext,
  type CSSProperties,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import * as styles from "./FontMenu.module.less";
import {
  activeRemoteFont,
  builtinGroup,
  fallbackOf,
  type FontGroup,
  fontGroups,
  overrideCss,
  previewUrl,
  readConsent,
  readSelection,
  remoteFonts,
  safeLocalStorage,
  setStyle,
  setStylesheet,
  storeConsent,
  storeSelection,
  stylesheetUrl,
} from "./fonts.ts";

const strings = {
  en: {
    groups: {
      handwriting: "Handwriting",
      historic: "Historic",
      book: "Books",
      reading: "Easy to read",
      code: "Code & typewriter",
      retro: "Retro & fun",
      other: "More",
    },
    consent:
      "Most fonts are loaded from Google Fonts. Loading them sends your IP address to Google (see Google's privacy policy).",
    allow: "Load more fonts",
    withdraw: "Stop loading fonts from Google",
  },
  de: {
    groups: {
      handwriting: "Handschrift",
      historic: "Historisch",
      book: "Buchschriften",
      reading: "Gut lesbar",
      code: "Code & Schreibmaschine",
      retro: "Retro & Spaß",
      other: "Weitere",
    },
    consent:
      "Die meisten Schriften werden von Google Fonts geladen. Dabei wird deine IP-Adresse an Google übertragen (siehe Googles Datenschutzerklärung).",
    allow: "Weitere Schriften laden",
    withdraw: "Keine Schriften mehr von Google laden",
  },
} as const;

function useStrings() {
  const { locale } = useIntl();
  return locale.startsWith("de") ? strings.de : strings.en;
}

const overrideStyleId = "static-site-typing-font";
const overrideLinkId = "static-site-typing-font-css";
const previewLinkId = "static-site-font-preview-css";

export function TypewriterFontDialog({
  onAllow,
  onLocal,
}: {
  onAllow: () => void;
  onLocal: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const de = useIntl().locale.startsWith("de");
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="typewriter-font-title"
      className={styles.fontDialog}
      onKeyDown={(event) => event.stopPropagation()}
      onCancel={(event) => {
        event.preventDefault();
        onLocal();
      }}
    >
      <h2 id="typewriter-font-title">
        {de
          ? "Special Elite von Google Fonts laden?"
          : "Load Special Elite from Google Fonts?"}
      </h2>
      <p>
        {de
          ? "Special Elite imitiert den Abdruck eines alten Farbbands. Beim Laden wird deine IP-Adresse an Google übertragen. Mit Courier Prime bleibt die Schrift lokal."
          : "Special Elite has the uneven ink of a vintage typewriter ribbon. Loading it shares your IP address with Google. Use Courier Prime to keep the font local."}
      </p>
      <div>
        <button type="button" onClick={onLocal}>
          {de ? "Courier Prime behalten" : "Keep Courier Prime"}
        </button>
        <button type="button" onClick={onAllow}>
          {de ? "Google Fonts erlauben" : "Allow Google Fonts"}
        </button>
      </div>
    </dialog>
  );
}

/**
 * The state of the typing text font: built-in fonts from the settings,
 * remote fonts from browser storage. Applies the selected remote font to the
 * typing text.
 */
export function useTypingFont() {
  const { settings, updateSettings } = useSettings();
  const { language } = KeyboardOptions.from(settings);
  const fonts = Font.select(language);
  const font = Font.find(fonts, settings.get(textDisplayProps.font));
  const [consent, setConsent] = useState(() => readConsent(safeLocalStorage()));
  const [selection, setSelection] = useState(() =>
    readSelection(safeLocalStorage()),
  );
  const remoteAvailable = language.script === "latin";
  // The built-in font supplies the glyphs of the whitespace markers.
  const builtinFamily = String(font.cssProperties.fontFamily);
  const remote = remoteAvailable
    ? activeRemoteFont(consent, selection, font.id)
    : null;
  useEffect(() => {
    if (remote != null) {
      setStylesheet(overrideLinkId, stylesheetUrl([remote.family]));
      setStyle(
        overrideStyleId,
        overrideCss(
          `.${textLinesStyles.root}, [data-typing-band]`,
          remote,
          builtinFamily,
        ),
      );
    } else {
      setStylesheet(overrideLinkId, null);
      setStyle(overrideStyleId, null);
    }
  }, [remote, builtinFamily]);
  return {
    fonts,
    replaceSelection: (value: typeof selection) => {
      setSelection(value);
      storeSelection(safeLocalStorage(), value);
    },
    // The offered Google fonts are Latin fonts.
    remoteAvailable,
    selectedId: remote != null ? `remote:${remote.family}` : font.id,
    consent,
    selectBuiltin: (id: string, base: Settings = settings) => {
      setSelection(null);
      storeSelection(safeLocalStorage(), null);
      updateSettings(base.set(textDisplayProps.font, fonts.get(id)));
    },
    selectRemote: (family: string) => {
      const value = { family, baseFontId: font.id };
      setSelection(value);
      storeSelection(safeLocalStorage(), value);
    },
    allow: () => {
      setConsent(true);
      storeConsent(safeLocalStorage(), true);
    },
    withdraw: () => {
      setConsent(false);
      setSelection(null);
      storeConsent(safeLocalStorage(), false);
      setStylesheet(previewLinkId, null);
    },
  };
}

type Item = {
  readonly id: string;
  readonly name: string;
  readonly style: CSSProperties;
  readonly onSelect: () => void;
};

export const TypingFontContext = createContext<ReturnType<
  typeof useTypingFont
> | null>(null);

export function FontPicker() {
  const state = useTypingFontContext();
  const { locale } = useIntl();
  const { settings, updateSettings } = useSettings();
  const bold = settings.get(textDisplayProps.boldInk);
  const boldLabel = locale.startsWith("de")
    ? "Übungstext fett"
    : "Bold passage text";
  const name = state.selectedId.startsWith("remote:")
    ? state.selectedId.slice(7)
    : state.fonts.get(state.selectedId).name;
  return (
    <>
      <ToolbarPicker
        label={locale.startsWith("de") ? "Schriftart" : "Font"}
        help={
          locale.startsWith("de")
            ? "Schriftart für den Übungstext wählen."
            : "Choose the font for the passage."
        }
        value={name}
        icon={mdiFormatFont}
      >
        {(close) => <FontMenu state={state} onClose={close} />}
      </ToolbarPicker>
      <IconButton
        title={
          locale.startsWith("de")
            ? "Den gesamten Übungstext fett oder normal anzeigen."
            : "Switch the whole passage between bold and regular text."
        }
        aria-label={boldLabel}
        aria-pressed={bold}
        icon={<Icon shape={mdiFormatBold} />}
        onClick={() =>
          updateSettings(settings.set(textDisplayProps.boldInk, !bold))
        }
      />
    </>
  );
}

export function useTypingFontContext() {
  const state = useContext(TypingFontContext);
  if (!state) throw new Error("Missing typing font context");
  return state;
}

/**
 * One list of typing text fonts, grouped by style, without telling where a
 * font comes from. Asks for consent before any remote font is loaded.
 */
export function FontMenu({
  state,
  onClose,
}: {
  readonly state: ReturnType<typeof useTypingFont>;
  readonly onClose: () => void;
}): ReactNode {
  const s = useStrings();
  const {
    fonts,
    selectedId,
    consent,
    remoteAvailable,
    selectBuiltin,
    selectRemote,
    allow,
    withdraw,
  } = state;
  const list = useRef(null);
  const selected = useRef(null);
  useEffect(() => {
    if (consent && remoteAvailable) {
      setStylesheet(previewLinkId, previewUrl());
    }
  }, [consent, remoteAvailable]);
  useEffect(() => {
    ensureVisible(list.current, selected.current);
  });
  const groups = new Map<FontGroup, Item[]>(fontGroups.map((g) => [g, []]));
  for (const font of fonts) {
    const group = builtinGroup(font);
    if (group != null) {
      groups.get(group)!.push({
        id: font.id,
        name: font.name,
        style: font.cssProperties,
        onSelect: () => {
          selectBuiltin(font.id);
          onClose();
        },
      });
    }
  }
  if (consent && remoteAvailable) {
    for (const { family, group } of remoteFonts) {
      groups.get(group)!.push({
        id: `remote:${family}`,
        name: family,
        style: { fontFamily: `"${family}", ${fallbackOf(group)}` },
        onSelect: () => {
          selectRemote(family);
          onClose();
        },
      });
    }
  }
  return (
    <div className={styles.root}>
      {!consent && remoteAvailable && (
        <div className={styles.consent}>
          <p>{s.consent}</p>
          <button type="button" className={styles.allow} onClick={allow}>
            {s.allow}
          </button>
        </div>
      )}
      <ul ref={list} className={styles.menu}>
        {[...groups].map(
          ([group, items]) =>
            items.length > 0 && (
              <li key={group} role="presentation">
                <div className={styles.heading}>{s.groups[group]}</div>
                <ul role="group" className={styles.group}>
                  {items
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((item) => (
                      <li
                        key={item.id}
                        ref={item.id === selectedId ? selected : null}
                      >
                        <button
                          type="button"
                          aria-pressed={item.id === selectedId}
                          className={clsx(
                            styles.item,
                            item.id === selectedId && styles.item_selected,
                          )}
                          style={item.style}
                          onClick={(event) => {
                            event.preventDefault();
                            item.onSelect();
                          }}
                        >
                          {item.name}
                        </button>
                      </li>
                    ))}
                </ul>
              </li>
            ),
        )}
      </ul>
      {consent && remoteAvailable && (
        <button type="button" className={styles.withdraw} onClick={withdraw}>
          {s.withdraw}
        </button>
      )}
    </div>
  );
}
