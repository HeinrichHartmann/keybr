import { ScreenFrame, usePageData } from "@keybr/pages-shared";
import { Button, Field, FieldList, TextField } from "@keybr/widget";
import { useEffect, useState } from "react";
import {
  addProfile,
  avatars,
  canRemoveProfile,
  cleanName,
  deleteProfileData,
  type Profile,
  profileAvatar,
  rawStorage,
  readRegistry,
  type Registry,
  removeProfile,
  renameProfile,
  selectProfile,
  setAvatar,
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

/** Reloads the app on the current page with the new profile's storage. */
export function reloadHere() {
  window.location.reload();
}

/** A standalone page with the profile list, used by the tests. */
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
      <ProfileList {...props} />
    </ScreenFrame>
  );
}

/**
 * The top of the profile page: every profile of this browser, to switch to
 * another person, add, rename (click the name), pick an avatar (click the
 * avatar) or delete one. Switching reloads the app, so that every part of
 * it reads the storage of the new profile from the start.
 */
export function ProfileList({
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
  const [picking, setPicking] = useState<string | null>(null);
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
    <section className={styles.profiles} aria-label={strings.whoIsTyping}>
      <h2 className={styles.heading}>{strings.whoIsTyping}</h2>
      <ul className={styles.list}>
        {registry.profiles.map((profile) => {
          const current = profile.id === registry.current;
          const name = profileName(profile, strings);
          return (
            <li
              key={profile.id}
              className={styles.profile}
              aria-current={current ? "true" : undefined}
            >
              <div className={styles.row}>
                <button
                  type="button"
                  className={styles.avatar}
                  title={strings.pickAvatar}
                  aria-label={`${strings.pickAvatar}: ${name}`}
                  aria-expanded={picking === profile.id}
                  onClick={() =>
                    setPicking(picking === profile.id ? null : profile.id)
                  }
                >
                  {profileAvatar(profile)}
                </button>
                {editing === profile.id ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      rename(profile.id);
                    }}
                  >
                    <input
                      className={styles.rename}
                      size={16}
                      value={draft}
                      title={strings.renameProfile}
                      autoFocus={true}
                      onChange={(event) => setDraft(event.currentTarget.value)}
                      onBlur={() => rename(profile.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.preventDefault();
                          setEditing(null);
                        }
                      }}
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    className={styles.name}
                    title={strings.renameProfile}
                    onClick={() => {
                      setDraft(name);
                      setEditing(profile.id);
                    }}
                  >
                    {name}
                  </button>
                )}
                {current ? (
                  <span className={styles.current}>{strings.profileInUse}</span>
                ) : (
                  <Button
                    label={strings.switchProfile}
                    onClick={() => switchTo(profile.id)}
                  />
                )}
                {canRemoveProfile(registry, profile.id) && (
                  <Button
                    label={strings.removeProfile}
                    onClick={() => void remove(profile)}
                  />
                )}
              </div>
              {picking === profile.id && (
                <div className={styles.avatars} role="group">
                  {avatars.map((avatar) => (
                    <button
                      key={avatar}
                      type="button"
                      className={styles.avatar}
                      aria-pressed={profileAvatar(profile) === avatar}
                      onClick={() => {
                        save(setAvatar(registry, profile.id, avatar));
                        setPicking(null);
                      }}
                    >
                      {avatar}
                    </button>
                  ))}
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
      <p className={styles.note}>{strings.profilesNote}</p>
    </section>
  );
}
