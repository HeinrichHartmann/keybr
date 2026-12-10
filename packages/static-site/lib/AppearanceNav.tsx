import { Icon } from "@keybr/widget";
import {
  mdiFormatFont,
  mdiKeyboardOutline,
  mdiPaletteOutline,
  mdiVolumeHigh,
} from "@mdi/js";
import { clsx } from "clsx";
import { useIntl } from "react-intl";
import * as styles from "./NavMenu.module.less";

const items = [
  { id: "themes", en: "Themes", de: "Designs", icon: mdiPaletteOutline },
  { id: "text", en: "Text", de: "Text", icon: mdiFormatFont },
  { id: "keyboard", en: "Keyboard", de: "Tastatur", icon: mdiKeyboardOutline },
  { id: "sound", en: "Sound", de: "Klänge", icon: mdiVolumeHigh },
] as const;
export type Section = (typeof items)[number]["id"] | "custom";
export function appearanceSection(value: unknown): Section | undefined {
  return value === "custom"
    ? value
    : items.find((item) => item.id === value)?.id;
}
export function AppearanceNav({
  section,
  show,
}: {
  section: Section;
  show: (section: Section) => void;
}) {
  const de = useIntl().locale.startsWith("de");
  return (
    <div className={styles.rail}>
      {items.map(({ id, en, de: german, icon }) => {
        const active =
          section === id || (section === "custom" && id === "themes");
        return (
          <button
            type="button"
            key={id}
            aria-current={active ? "page" : undefined}
            className={clsx(styles.link, active && styles.active)}
            onClick={() => show(id)}
          >
            <Icon className={styles.icon} shape={icon} />
            {de ? german : en}
          </button>
        );
      })}
    </div>
  );
}
