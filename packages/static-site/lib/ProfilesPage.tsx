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

/** The name of the active profile, for the navigation rail. */
export function useActiveProfileName(): string {
  const strings = getShellStrings(usePageData().locale);
  const registry = readRegistry(rawStorage().local);
  return profileName(
    registry.profiles.find(({ id }) => id === registry.current),
    strings,
  );
}

/**
 * Lists the local profiles of this browser: switch to another person, add,
 * rename or delete a profile. Switching reloads the app, so that every part
 * of it reads the storage of the new profile from the start.
 */
export default function ProfilesPage({
  reload = () => {
    window.location.hash = "#/";
    window.location.reload();
  },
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
  useEffect(() => {
    document.title = strings.whoIsTyping;
  }, [strings]);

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
    <ScreenFrame title={strings.whoIsTyping}>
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
    </ScreenFrame>
  );
}
