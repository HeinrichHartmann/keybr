import { Pages, usePageData } from "@keybr/pages-shared";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import * as styles from "./ProfileMenu.module.less";
import {
  isPersonalized,
  profileAvatar,
  rawStorage,
  readRegistry,
  selectProfile,
  writeRegistry,
} from "./profiles.ts";
import { profileName, reloadHere } from "./ProfilesPage.tsx";
import { getShellStrings } from "./strings.ts";

/**
 * The avatar of the person typing, at the top right of every screen, once
 * there is more than one profile. A click shows the name and the other
 * people; picking one switches the profile. With a single profile (the
 * default, browser-local mode) nothing is shown.
 */
export function ProfileMenu({
  reload = reloadHere,
}: {
  readonly reload?: () => void;
}) {
  const strings = getShellStrings(usePageData().locale);
  const raw = rawStorage();
  const registry = readRegistry(raw.local);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  if (!isPersonalized(registry)) return null;
  const current = registry.profiles.find(({ id }) => id === registry.current);
  const others = registry.profiles.filter(({ id }) => id !== registry.current);
  return (
    <div
      ref={root}
      className={styles.root}
      data-profile-menu=""
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        className={styles.avatar}
        title={`${strings.whoIsTyping} ${profileName(current, strings)}`}
        aria-label={profileName(current, strings)}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {profileAvatar(current)}
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          <div className={styles.current}>
            <span className={styles.big}>{profileAvatar(current)}</span>
            <span className={styles.hello}>
              {strings.hello.replace("{name}", profileName(current, strings))}
            </span>
            <Link
              role="menuitem"
              className={styles.manage}
              to={Pages.profile.path}
              onClick={() => setOpen(false)}
            >
              {strings.manageProfiles}
            </Link>
          </div>
          {others.length > 0 && (
            <div className={styles.others}>{strings.switchTo}</div>
          )}
          {others.map((profile) => (
            <button
              key={profile.id}
              type="button"
              role="menuitem"
              className={styles.item}
              onClick={() => {
                if (raw.local == null) return;
                writeRegistry(raw.local, selectProfile(registry, profile.id));
                reload();
              }}
            >
              <span>{profileAvatar(profile)}</span>
              {profileName(profile, strings)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
