import { useIntlDisplayNames } from "@keybr/intl";
import { KeyboardOptions } from "@keybr/keyboard";
import { type PageInfo, Pages, usePageData } from "@keybr/pages-shared";
import { type Settings, useSettings } from "@keybr/settings";
import { Icon } from "@keybr/widget";
import {
  mdiAccountSwitchOutline,
  mdiBookOpenPageVariantOutline,
  mdiClipboardTextOutline,
  mdiFormatListBulleted,
  mdiKeyboardOutline,
  mdiTune,
} from "@mdi/js";
import { clsx } from "clsx";
import { type ReactNode } from "react";
import { useIntl } from "react-intl";
import { NavLink, useLocation } from "react-router";
import {
  type BuildInfo,
  buildInfo as defaultBuildInfo,
  sourceUrl,
} from "./build-info.ts";
import { FullscreenButton } from "./FullscreenButton.tsx";
import { languageSetups } from "./language-setups.ts";
import { useSwitchLanguage } from "./LanguageSwitch.tsx";
import { useLocaleControl } from "./LocaleContext.tsx";
import * as extra from "./NavMenu.module.less";
import { useActiveProfileName } from "./ProfilesPage.tsx";
import { getShellStrings } from "./strings.ts";

export function NavMenu({
  buildInfo = defaultBuildInfo,
}: {
  readonly buildInfo?: BuildInfo;
}) {
  const strings = getShellStrings(usePageData().locale);
  const de = useIntl().locale.startsWith("de");
  const profile = useActiveProfileName();
  return (
    <div className={extra.rail}>
      <MenuItem>
        <FullscreenButton />
      </MenuItem>
      <MenuItem>
        <RailLink
          to="/profiles"
          label={profile}
          title={strings.whoIsTyping}
          icon={mdiAccountSwitchOutline}
        />
      </MenuItem>
      <MenuItem>
        <RailLink
          to="/guided"
          label={strings.guided}
          icon={mdiKeyboardOutline}
        />
      </MenuItem>
      <MenuItem>
        <RailLink
          to="/books/pick"
          label={strings.books}
          icon={mdiBookOpenPageVariantOutline}
        />
      </MenuItem>
      <MenuItem>
        <RailLink
          to="/words"
          label={strings.words}
          icon={mdiFormatListBulleted}
        />
      </MenuItem>
      <MenuItem>
        <RailLink
          to="/custom"
          label={strings.customText}
          icon={mdiClipboardTextOutline}
        />
      </MenuItem>
      <MenuItem>
        <MenuItemLink page={Pages.profile} />
      </MenuItem>
      <MenuItem>
        <MenuItemLink page={Pages.typingTest} />
      </MenuItem>
      <MenuItem>
        <RailLink
          to="/preferences"
          label={de ? "Einstellungen" : "Preferences"}
          icon={mdiTune}
        />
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
  return <div>{children}</div>;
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
    <RailLink
      to={path}
      label={formatMessage(label)}
      title={title && formatMessage(title)}
      icon={icon ?? ""}
    />
  );
}

function RailLink({
  to,
  label,
  title,
  icon,
}: {
  to: string;
  label: string;
  title?: string;
  icon: string;
}) {
  const { pathname } = useLocation();
  return (
    <NavLink
      className={({ isActive }) =>
        clsx(
          extra.link,
          (isActive || (to === "/books/pick" && pathname === "/books")) &&
            extra.active,
        )
      }
      to={to}
      data-guide-target={to === "/books/pick" ? "text" : undefined}
      state={to === "/preferences" ? { from: pathname } : undefined}
      title={title}
    >
      <Icon className={extra.icon} shape={icon} />
      <span>{label}</span>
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

/** The dropdown choice: the setup of the typing language, else the UI locale. */
function currentSetupId(settings: Settings, locale: string): string {
  const { language } = KeyboardOptions.from(settings);
  return (
    languageSetups.find((setup) => setup.language === language)?.id ?? locale
  );
}

function LanguageSelector() {
  const { locale } = usePageData();
  const { available } = useLocaleControl();
  const switchLanguage = useSwitchLanguage();
  const { formatLocalLanguageName } = useIntlDisplayNames();
  const { settings } = useSettings();
  if (available.length < 2) {
    return null;
  }
  const label = getShellStrings(locale).language;
  return (
    <label className={extra.language} data-guide-target="language">
      <span>{label}</span>
      <select
        className={extra.select}
        aria-label={label}
        value={currentSetupId(settings, locale)}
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
