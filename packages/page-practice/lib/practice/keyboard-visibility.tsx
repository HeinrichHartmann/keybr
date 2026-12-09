// Fork addition (not in upstream): hide the practice keyboard from the UI and
// show it again from the settings. See docs/fork.md.
//
// The keyboard is hidden by switching the practice page to upstream's compact
// layout, which has no keyboard. The view preference is the one upstream's
// "Switch the current interface layout" button uses.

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
}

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
  const [visible, setVisible] = useState(
    () => Preferences.get(propView) === View.Normal,
  );
  return (
    <FieldList>
      <Field>
        <CheckBox
          label={show}
          checked={visible}
          onChange={(value) => {
            Preferences.set(propView, value ? View.Normal : View.Compact);
            setVisible(value);
          }}
        />
      </Field>
    </FieldList>
  );
}
