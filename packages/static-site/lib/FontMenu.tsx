import { KeyboardOptions } from "@keybr/keyboard";
import { ToolbarPicker } from "@keybr/pages-shared";
import { type Settings, useSettings } from "@keybr/settings";
import { Font, textDisplayProps } from "@keybr/textinput";
import * as textLinesStyles from "@keybr/textinput-ui/lib/TextLines.module.less";
import { ensureVisible } from "@keybr/widget";
import { mdiFormatFont } from "@mdi/js";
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
        overrideCss(`.${textLinesStyles.root}`, remote, builtinFamily),
      );
    } else {
      setStylesheet(overrideLinkId, null);
      setStyle(overrideStyleId, null);
    }
  }, [remote, builtinFamily]);
  return {
    fonts,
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

const TypingFontContext = createContext<ReturnType<
  typeof useTypingFont
> | null>(null);

export function TypingFontProvider({ children }: { children: ReactNode }) {
  const state = useTypingFont();
  return (
    <TypingFontContext.Provider value={state}>
      {children}
    </TypingFontContext.Provider>
  );
}

export function FontPicker() {
  const state = useTypingFontContext();
  const { locale } = useIntl();
  const name = state.selectedId.startsWith("remote:")
    ? state.selectedId.slice(7)
    : state.fonts.get(state.selectedId).name;
  return (
    <ToolbarPicker
      label={locale.startsWith("de") ? "Schriftart" : "Font"}
      value={name}
      icon={mdiFormatFont}
    >
      {(close) => <FontMenu state={state} onClose={close} />}
    </ToolbarPicker>
  );
}

export function useTypingFontContext() {
  const state = useContext(TypingFontContext);
  if (!state) throw new Error("Missing TypingFontProvider");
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
