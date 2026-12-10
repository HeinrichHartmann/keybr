// Fork addition (not in upstream): hide the practice keyboard from the UI and
// show it again from the settings. See docs/fork.md.
//
// Preserve the original three stored values; the fourth adds keyboard without statistics.

import { enumProp, Preferences } from "@keybr/settings";
import { CheckBox, Field, FieldList, Icon, IconButton } from "@keybr/widget";
import { mdiClose } from "@mdi/js";
import { type ReactNode, useState } from "react";
import { useIntl } from "react-intl";
import * as styles from "./keyboard-visibility.module.less";

export enum View {
  Normal = 1,
  Compact = 2,
  Bare = 3,
  KeyboardOnly = 4,
}

export const hasKeyboard = (view: View) =>
  view === View.Normal || view === View.KeyboardOnly;
export const hasStatistics = (view: View) =>
  view === View.Normal || view === View.Compact;
export const practiceView = (keyboard: boolean, statistics: boolean) =>
  keyboard
    ? statistics
      ? View.Normal
      : View.KeyboardOnly
    : statistics
      ? View.Compact
      : View.Bare;

export const propView = enumProp("prefs.practice.view", View, View.Compact);

// New texts are kept here instead of upstream's translation files, which the
// build would otherwise need for every new message.
const strings = {
  en: {
    hide: "Hide the keyboard. Show it again in the settings.",
    show: "Show the keyboard on the practice page",
  },
  de: {
    hide: "Tastatur ausblenden. In den Einstellungen wieder einblenden.",
    show: "Tastatur auf der Übungsseite anzeigen",
  },
} as const;

function useStrings() {
  const { locale } = useIntl();
  return locale.startsWith("de") ? strings.de : strings.en;
}

/** A close button shown in the top left corner while hovering the keyboard. */
export function HideKeyboardButton({
  onClick,
}: {
  readonly onClick: () => void;
}): ReactNode {
  const { hide } = useStrings();
  return (
    <div
      className={styles.hideKeyboard}
      // Keep the focus in the text area. Otherwise the press blurs it, the
      // page layout changes, and the button moves away before the click.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
    >
      <IconButton
        icon={<Icon shape={mdiClose} />}
        title={hide}
        onClick={onClick}
      />
    </div>
  );
}

/** The settings checkbox to show the practice keyboard again. */
export function ShowKeyboardProp(): ReactNode {
  const { show } = useStrings();
  const [visible, setVisible] = useState(() =>
    hasKeyboard(Preferences.get(propView)),
  );
  return (
    <FieldList>
      <Field>
        <CheckBox
          label={show}
          checked={visible}
          onChange={(value) => {
            Preferences.set(
              propView,
              practiceView(value, hasStatistics(Preferences.get(propView))),
            );
            setVisible(value);
          }}
        />
      </Field>
    </FieldList>
  );
}
