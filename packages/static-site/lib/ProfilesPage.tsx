import { ScreenFrame, usePageData } from "@keybr/pages-shared";
import { Button, Field, FieldList, TextField } from "@keybr/widget";
import { useEffect, useState } from "react";
import {
  addProfile,
  canRemoveProfile,
  cleanName,
  deleteProfileData,
  type Profile,
  rawStorage,
  readRegistry,
  type Registry,
  removeProfile,
  renameProfile,
  selectProfile,
  writeRegistry,
} from "./profiles.ts";
import * as styles from "./ProfilesPage.module.less";
import { getShellStrings, type ShellStrings } from "./strings.ts";

/** The shown name of a profile; the default profile may have no name. */
export function profileName(
  profile: Profile | undefined,
  strings: ShellStrings,
): string {
  return profile?.name || strings.defaultProfileName;
}

/**
 * Lists the local profiles of this browser: switch to another person, add,
 * rename or delete a profile. Switching reloads the app, so that every part
 * of it reads the storage of the new profile from the start.
 */
export default function ProfilesPage(props: {
  readonly reload?: () => void;
  readonly confirm?: (message: string) => boolean;
}) {
  const strings = getShellStrings(usePageData().locale);
  useEffect(() => {
    document.title = strings.whoIsTyping;
  }, [strings]);
  return (
    <ScreenFrame title={strings.whoIsTyping}>
      <ProfileManager {...props} />
    </ScreenFrame>
  );
}

/** Reloads the app on the current page with the new profile's storage. */
function reloadHere() {
  window.location.reload();
}

/**
 * The top of the profile page: who is typing, switch to another person, and
 * (folded) add, rename or delete profiles.
 */
export function ProfileSwitcher({
  reload = reloadHere,
}: {
  readonly reload?: () => void;
}) {
  const strings = getShellStrings(usePageData().locale);
  const raw = rawStorage();
  const registry = readRegistry(raw.local);
  return (
    <section className={styles.switcher} aria-label={strings.whoIsTyping}>
      <label className={styles.row}>
        <span className={styles.name}>{strings.whoIsTyping}</span>
        <select
          value={registry.current}
          disabled={raw.local == null || registry.profiles.length < 2}
          onChange={(event) => {
            if (raw.local == null) return;
            writeRegistry(
              raw.local,
              selectProfile(registry, event.currentTarget.value),
            );
            reload();
          }}
        >
          {registry.profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profileName(profile, strings)}
            </option>
          ))}
        </select>
      </label>
      <details className={styles.manage}>
        <summary>{strings.manageProfiles}</summary>
        <ProfileManager reload={reload} />
      </details>
    </section>
  );
}

/** Lists the profiles to switch, add, rename or delete them. */
export function ProfileManager({
  reload = reloadHere,
  confirm = (message: string) => window.confirm(message),
}: {
  readonly reload?: () => void;
  readonly confirm?: (message: string) => boolean;
}) {
  const strings = getShellStrings(usePageData().locale);
  const raw = rawStorage();
  const [registry, setRegistry] = useState(() => readRegistry(raw.local));
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [newName, setNewName] = useState("");

  const save = (next: Registry) => {
    if (raw.local != null) {
      writeRegistry(raw.local, next);
    }
    setRegistry(next);
  };

  const switchTo = (id: string) => {
    save(selectProfile(registry, id));
    reload();
  };

  const rename = (id: string) => {
    if (cleanName(draft) !== "") {
      save(renameProfile(registry, id, draft));
    }
    setEditing(null);
  };

  const remove = async (profile: Profile) => {
    const name = profileName(profile, strings);
    if (!confirm(strings.confirmRemoveProfile.replace("{name}", name))) {
      return;
    }
    save(removeProfile(registry, profile.id));
    await deleteProfileData(profile.id, {
      ...raw,
      cookies: { set: (cookie) => (document.cookie = cookie) },
    });
  };

  const add = () => {
    if (cleanName(newName) !== "") {
      save(addProfile(registry, newName));
      setNewName("");
    }
  };

  return (
    <>
      <p className={styles.note}>{strings.profilesNote}</p>
      <ul className={styles.list}>
        {registry.profiles.map((profile) => {
          const current = profile.id === registry.current;
          return (
            <li
              key={profile.id}
              className={styles.profile}
              aria-current={current ? "true" : undefined}
            >
              {editing === profile.id ? (
                <form
                  className={styles.row}
                  onSubmit={(event) => {
                    event.preventDefault();
                    rename(profile.id);
                  }}
                >
                  <TextField
                    size={16}
                    value={draft}
                    title={strings.renameProfile}
                    onChange={setDraft}
                  />
                  <Button
                    label={strings.saveName}
                    onClick={() => rename(profile.id)}
                  />
                  <Button
                    label={strings.cancel}
                    onClick={() => setEditing(null)}
                  />
                </form>
              ) : (
                <div className={styles.row}>
                  <span className={styles.name}>
                    {profileName(profile, strings)}
                  </span>
                  {current ? (
                    <span className={styles.current}>
                      {strings.profileInUse}
                    </span>
                  ) : (
                    <Button
                      label={strings.switchProfile}
                      onClick={() => switchTo(profile.id)}
                    />
                  )}
                  <Button
                    label={strings.renameProfile}
                    onClick={() => {
                      setDraft(profileName(profile, strings));
                      setEditing(profile.id);
                    }}
                  />
                  {canRemoveProfile(registry, profile.id) && (
                    <Button
                      label={strings.removeProfile}
                      onClick={() => void remove(profile)}
                    />
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <FieldList>
          <Field>
            <TextField
              size={16}
              value={newName}
              placeholder={strings.newProfileName}
              title={strings.newProfileName}
              onChange={setNewName}
            />
          </Field>
          <Field>
            <Button
              label={strings.addProfile}
              onClick={add}
              disabled={cleanName(newName) === ""}
            />
          </Field>
        </FieldList>
      </form>
    </>
  );
}
