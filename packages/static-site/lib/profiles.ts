import { ThemePrefs } from "@keybr/themes";

/**
 * Local profiles: several people share one browser, each with their own
 * settings, results, reading positions and theme. There is no server and no
 * password; everything stays in this browser's storage.
 *
 * Before the app starts (see `profile-boot.ts`), `localStorage`,
 * `sessionStorage` and `indexedDB` are replaced by views of the active
 * profile, so upstream code needs no change. The default profile uses the
 * keys and databases as they are, so the data of a single user becomes the
 * default profile without a migration. Another profile prefixes its storage
 * keys with `profile:<id>:` and suffixes its database names with `@<id>`.
 */

export const defaultProfileId = "default";

/** The list of profiles and the active one, kept in the raw local storage. */
export const registryKey = "static-site.profiles";

const keyPrefix = "profile:";

export type Profile = {
  readonly id: string;
  /** Null for the default profile until it is renamed. */
  readonly name: string | null;
  /** An emoji the person picked, see `avatars`. */
  readonly avatar?: string | null;
};

/** The avatars to pick from, made for kids. */
export const avatars: readonly string[] = [
  "🐱",
  "🐶",
  "🦊",
  "🐼",
  "🐸",
  "🦁",
  "🐵",
  "🐰",
  "🐻",
  "🐯",
  "🐨",
  "🐷",
  "🦄",
  "🐙",
  "🐢",
  "🐝",
  "🦉",
  "🐳",
  "🦖",
  "🚀",
  "⚽",
  "🌻",
  "🎸",
  "⭐",
];

/** The avatar of a profile; one is chosen from the id until one is picked. */
export function profileAvatar(profile: Profile | undefined): string {
  if (profile?.avatar) return profile.avatar;
  let hash = 0;
  for (const c of profile?.id ?? "") hash = (hash * 31 + c.charCodeAt(0)) | 0;
  return avatars[Math.abs(hash) % avatars.length];
}

/**
 * More than one profile, or a renamed one or one with a picked avatar: the
 * avatar menu shows on every screen.
 */
export function isPersonalized(registry: Registry): boolean {
  return (
    registry.profiles.length > 1 ||
    registry.profiles.some(({ name, avatar }) => Boolean(name) || Boolean(avatar))
  );
}

export function setAvatar(
  registry: Registry,
  id: string,
  avatar: string,
): Registry {
  return {
    ...registry,
    profiles: registry.profiles.map((profile) =>
      profile.id === id ? { ...profile, avatar } : profile,
    ),
  };
}

export type Registry = {
  readonly current: string;
  readonly profiles: readonly Profile[];
};

const initialRegistry: Registry = {
  current: defaultProfileId,
  profiles: [{ id: defaultProfileId, name: null }],
};

const idPattern = /^[a-z0-9]{1,32}$/;

export function readRegistry(
  storage: Pick<Storage, "getItem"> | null,
): Registry {
  let value: unknown = null;
  try {
    value = JSON.parse(storage?.getItem(registryKey) ?? "null");
  } catch {
    value = null;
  }
  if (value == null || typeof value !== "object") {
    return initialRegistry;
  }
  const { current, profiles } = value as Partial<Registry>;
  const valid: Profile[] = [];
  for (const profile of Array.isArray(profiles) ? profiles : []) {
    const { id, name, avatar } = (profile ?? {}) as Partial<Profile>;
    if (
      typeof id === "string" &&
      idPattern.test(id) &&
      (name == null || typeof name === "string") &&
      !valid.some((other) => other.id === id)
    ) {
      valid.push({
        id,
        name: name ?? null,
        ...(typeof avatar === "string" ? { avatar } : {}),
      });
    }
  }
  if (!valid.some(({ id }) => id === defaultProfileId)) {
    valid.unshift({ id: defaultProfileId, name: null });
  }
  return {
    current: valid.some(({ id }) => id === current)
      ? (current as string)
      : defaultProfileId,
    profiles: valid,
  };
}

export function writeRegistry(
  storage: Pick<Storage, "setItem">,
  registry: Registry,
): void {
  storage.setItem(registryKey, JSON.stringify(registry));
}

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, 40);
}

export function addProfile(
  registry: Registry,
  name: string,
  id: string = newProfileId(registry),
): Registry {
  return {
    ...registry,
    profiles: [...registry.profiles, { id, name: cleanName(name) }],
  };
}

export function renameProfile(
  registry: Registry,
  id: string,
  name: string,
): Registry {
  return {
    ...registry,
    profiles: registry.profiles.map((profile) =>
      profile.id === id ? { ...profile, name: cleanName(name) } : profile,
    ),
  };
}

/** The default profile and the active profile cannot be removed. */
export function canRemoveProfile(registry: Registry, id: string): boolean {
  return id !== defaultProfileId && id !== registry.current;
}

export function removeProfile(registry: Registry, id: string): Registry {
  if (!canRemoveProfile(registry, id)) {
    throw new Error(`Cannot remove the profile "${id}"`);
  }
  return {
    ...registry,
    profiles: registry.profiles.filter((profile) => profile.id !== id),
  };
}

export function selectProfile(registry: Registry, id: string): Registry {
  if (!registry.profiles.some((profile) => profile.id === id)) {
    throw new Error(`Unknown profile "${id}"`);
  }
  return { ...registry, current: id };
}

function newProfileId(registry: Registry): string {
  for (;;) {
    const id = Math.random().toString(36).slice(2, 10);
    if (
      idPattern.test(id) &&
      !registry.profiles.some((profile) => profile.id === id)
    ) {
      return id;
    }
  }
}

/** Whether a raw storage key belongs to the profile, and its name there. */
function ownKey(id: string, key: string): string | null {
  if (id === defaultProfileId) {
    return key === registryKey || key.startsWith(keyPrefix) ? null : key;
  }
  const prefix = `${keyPrefix}${id}:`;
  return key.startsWith(prefix) ? key.slice(prefix.length) : null;
}

function rawKey(id: string, key: string): string {
  return id === defaultProfileId ? key : `${keyPrefix}${id}:${key}`;
}

/**
 * A view of a storage that holds only the keys of one profile. The default
 * profile sees the keys without a profile prefix, except the registry.
 */
export class ProfileStorage implements Storage {
  [name: string]: any;

  readonly #raw: Storage;
  readonly #id: string;

  constructor(raw: Storage, id: string) {
    this.#raw = raw;
    this.#id = id;
  }

  #keys(): string[] {
    const keys: string[] = [];
    for (let i = 0; i < this.#raw.length; i++) {
      const key = this.#raw.key(i);
      const own = key != null ? ownKey(this.#id, key) : null;
      if (own != null) {
        keys.push(own);
      }
    }
    return keys;
  }

  get length(): number {
    return this.#keys().length;
  }

  key(index: number): string | null {
    return this.#keys()[index] ?? null;
  }

  getItem(key: string): string | null {
    return this.#raw.getItem(rawKey(this.#id, key));
  }

  setItem(key: string, value: string): void {
    this.#raw.setItem(rawKey(this.#id, key), value);
  }

  removeItem(key: string): void {
    this.#raw.removeItem(rawKey(this.#id, key));
  }

  clear(): void {
    for (const key of this.#keys()) {
      this.removeItem(key);
    }
  }
}

export function profileDatabaseName(id: string, name: string): string {
  return id === defaultProfileId ? name : `${name}@${id}`;
}

/**
 * A view of the IndexedDB factory that opens the databases of one profile.
 * The default profile does not see the databases of other profiles.
 */
export function profileIndexedDB(raw: IDBFactory, id: string): IDBFactory {
  const view: IDBFactory = {
    open: (name, version) =>
      version === undefined
        ? raw.open(profileDatabaseName(id, name))
        : raw.open(profileDatabaseName(id, name), version),
    deleteDatabase: (name) => raw.deleteDatabase(profileDatabaseName(id, name)),
    cmp: (a, b) => raw.cmp(a, b),
    databases: async () =>
      (await raw.databases()).flatMap((info) => {
        const own = ownDatabase(id, info.name ?? "");
        return own != null ? [{ ...info, name: own }] : [];
      }),
  };
  return view;
}

function ownDatabase(id: string, name: string): string | null {
  const at = name.lastIndexOf("@");
  if (id === defaultProfileId) {
    return at < 0 ? name : null;
  }
  return at >= 0 && name.slice(at + 1) === id ? name.slice(0, at) : null;
}

/** The browser storage as it was before `installProfiles()`. */
export type RawStorage = {
  readonly local: Storage | null;
  readonly session: Storage | null;
  readonly indexedDB: IDBFactory | null;
};

let active: { readonly id: string; readonly raw: RawStorage } | null = null;

/** The id of the profile whose data the app sees. */
export function activeProfileId(): string {
  return active?.id ?? defaultProfileId;
}

/** The unwrapped storage, for the profile registry and profile removal. */
export function rawStorage(): RawStorage {
  return active?.raw ?? captureStorage(globalThis);
}

function captureStorage(win: typeof globalThis): RawStorage {
  const get = <T>(read: () => T): T | null => {
    try {
      return read() ?? null;
    } catch {
      return null; // Storage can be disabled by the browser.
    }
  };
  return {
    local: get(() => win.localStorage),
    session: get(() => win.sessionStorage),
    indexedDB: get(() => win.indexedDB),
  };
}

/**
 * Replaces `localStorage`, `sessionStorage` and `indexedDB` of the window by
 * views of the active profile. Must run before any other app code.
 */
export function installProfiles(win: typeof globalThis = globalThis): string {
  const raw = captureStorage(win);
  const id = readRegistry(raw.local).current;
  const define = (name: string, value: unknown) =>
    Object.defineProperty(win, name, {
      value,
      configurable: true,
      enumerable: true,
    });
  if (raw.local != null)
    define("localStorage", new ProfileStorage(raw.local, id));
  if (raw.session != null) {
    define("sessionStorage", new ProfileStorage(raw.session, id));
  }
  if (raw.indexedDB != null) {
    define("indexedDB", profileIndexedDB(raw.indexedDB, id));
  }
  active = { id, raw };
  return id;
}

/** The cookie that holds the theme of a profile. */
export function themeCookieKey(id: string): string {
  return id === defaultProfileId
    ? ThemePrefs.cookieKey
    : `${ThemePrefs.cookieKey}-${id}`;
}

/** Deletes everything a removed profile kept in this browser. */
export async function deleteProfileData(
  id: string,
  {
    local,
    session,
    indexedDB,
    cookies,
  }: {
    readonly local: Storage | null;
    readonly session: Storage | null;
    readonly indexedDB: IDBFactory | null;
    readonly cookies: { set: (cookie: string) => void } | null;
  },
): Promise<void> {
  if (id === defaultProfileId) {
    throw new Error("Cannot delete the default profile");
  }
  for (const storage of [local, session]) {
    if (storage != null) {
      new ProfileStorage(storage, id).clear();
    }
  }
  if (indexedDB != null) {
    let names = ["history"];
    try {
      names = (await profileIndexedDB(indexedDB, id).databases()).map(
        ({ name }) => name!,
      );
    } catch {
      // `databases()` is missing in older browsers, delete the known ones.
    }
    for (const name of names) {
      await new Promise<void>((resolve) => {
        const request = indexedDB.deleteDatabase(profileDatabaseName(id, name));
        request.onsuccess =
          request.onerror =
          request.onblocked =
            () => resolve();
      });
    }
  }
  // Same default path as the cookie written by the theme provider.
  cookies?.set(`${themeCookieKey(id)}=; Max-Age=0; SameSite=Lax`);
}
