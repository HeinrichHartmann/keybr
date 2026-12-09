import { useIntlDisplayNames } from "@keybr/intl";
import { type PageInfo, Pages, usePageData } from "@keybr/pages-shared";
import { Icon } from "@keybr/widget";
import { clsx } from "clsx";
import { type ReactNode } from "react";
import { useIntl } from "react-intl";
import { NavLink } from "react-router";
import {
  type BuildInfo,
  buildInfo as defaultBuildInfo,
  sourceUrl,
} from "./build-info.ts";
import { useSwitchLanguage } from "./LanguageSwitch.tsx";
import { useLocaleControl } from "./LocaleContext.tsx";
import * as extra from "./NavMenu.module.less";
import { getShellStrings } from "./strings.ts";
import * as styles from "./upstream/NavMenu.module.less";
import { ThemeSwitcher } from "./upstream/ThemeSwitcher.tsx";

export function NavMenu({
  buildInfo = defaultBuildInfo,
}: {
  readonly buildInfo?: BuildInfo;
}) {
  return (
    <div className={styles.root}>
      <MenuItem>
        <ThemeSwitcher />
      </MenuItem>
      <MenuItem>
        <MenuItemLink page={Pages.practice} />
      </MenuItem>
      <MenuItem>
        <MenuItemLink page={Pages.profile} />
      </MenuItem>
      <MenuItem>
        <MenuItemLink page={Pages.typingTest} />
      </MenuItem>
      <MenuItem>
        <MenuItemLink page={Pages.help} />
      </MenuItem>
      <MenuItem>
        <MenuItemLink page={Pages.layouts} />
      </MenuItem>
      <MenuItem>
        <Footer buildInfo={buildInfo} />
      </MenuItem>
    </div>
  );
}

function MenuItem({ children }: { readonly children: ReactNode }) {
  return <div className={styles.item}>{children}</div>;
}

function MenuItemLink({
  page: {
    path,
    link: { label, title, icon },
  },
}: {
  readonly page: PageInfo;
}) {
  const { formatMessage } = useIntl();
  return (
    <NavLink
      className={({ isActive }) =>
        clsx(styles.link, isActive && styles.isActive)
      }
      to={path}
      title={title && formatMessage(title)}
    >
      <Icon className={styles.icon} shape={icon ?? ""} />
      <span className={styles.label}>{formatMessage(label)}</span>
    </NavLink>
  );
}

function Footer({ buildInfo }: { readonly buildInfo: BuildInfo }) {
  const { locale } = usePageData();
  const strings = getShellStrings(locale);
  return (
    <div className={extra.footer}>
      <LanguageSelector />
      <a href={sourceUrl(buildInfo)} target="_blank" rel="noreferrer">
        {strings.sourceCode}
      </a>
      <span className={extra.notice}>{strings.modification}</span>
    </div>
  );
}

function LanguageSelector() {
  const { locale } = usePageData();
  const { available } = useLocaleControl();
  const switchLanguage = useSwitchLanguage();
  const { formatLocalLanguageName } = useIntlDisplayNames();
  if (available.length < 2) {
    return null;
  }
  const label = getShellStrings(locale).language;
  return (
    <label className={extra.language}>
      <span>{label}</span>
      <select
        className={extra.select}
        aria-label={label}
        value={locale}
        onChange={(event) => {
          switchLanguage(event.currentTarget.value);
        }}
      >
        {available.map((id) => (
          <option key={id} value={id}>
            {formatLocalLanguageName(id)}
          </option>
        ))}
      </select>
    </label>
  );
}
