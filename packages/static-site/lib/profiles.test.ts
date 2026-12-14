import { test } from "node:test";
import {
  deepEqual,
  equal,
  isFalse,
  isNull,
  isTrue,
  rejects,
  throws,
} from "rich-assert";
import {
  addProfile,
  canRemoveProfile,
  defaultProfileId,
  deleteProfileData,
  installProfiles,
  profileIndexedDB,
  ProfileStorage,
  readRegistry,
  registryKey,
  removeProfile,
  renameProfile,
  selectProfile,
  themeCookieKey,
  writeRegistry,
} from "./profiles.ts";

class MemoryStorage implements Storage {
  [name: string]: any;
  readonly map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
}

function keys(storage: Storage): string[] {
  return Array.from({ length: storage.length }, (_, i) => storage.key(i)!);
}

test("a fresh browser has only the default profile, and it is active", () => {
  const registry = readRegistry(new MemoryStorage());
  deepEqual(registry, {
    current: defaultProfileId,
    profiles: [{ id: defaultProfileId, name: null }],
  });
});

test("a damaged registry falls back to a valid one", () => {
  const storage = new MemoryStorage();
  for (const value of [
    "{",
    "42",
    JSON.stringify({ current: "gone", profiles: [{ id: "BAD ID" }, null] }),
  ]) {
    storage.setItem(registryKey, value);
    deepEqual(readRegistry(storage), {
      current: defaultProfileId,
      profiles: [{ id: defaultProfileId, name: null }],
    });
  }
});

test("profiles are added, renamed, selected and removed", () => {
  const storage = new MemoryStorage();
  let registry = addProfile(readRegistry(storage), "  Anna  ", "anna1");
  registry = renameProfile(registry, defaultProfileId, "Dad");
  registry = selectProfile(registry, "anna1");
  writeRegistry(storage, registry);
  deepEqual(readRegistry(storage), {
    current: "anna1",
    profiles: [
      { id: defaultProfileId, name: "Dad" },
      { id: "anna1", name: "Anna" },
    ],
  });
  // Neither the default nor the active profile can be removed.
  isFalse(canRemoveProfile(registry, defaultProfileId));
  isFalse(canRemoveProfile(registry, "anna1"));
  throws(() => removeProfile(registry, "anna1"));
  registry = removeProfile(selectProfile(registry, defaultProfileId), "anna1");
  deepEqual(
    registry.profiles.map(({ id }) => id),
    [defaultProfileId],
  );
  throws(() => selectProfile(registry, "anna1"));
});

test("each profile sees only its own storage keys", () => {
  const raw = new MemoryStorage();
  raw.setItem("settings", "dad");
  raw.setItem(registryKey, "{}");
  const dad = new ProfileStorage(raw, defaultProfileId);
  const anna = new ProfileStorage(raw, "anna1");
  isNull(anna.getItem("settings"));
  anna.setItem("settings", "anna");
  anna.setItem("prefs.x", "1");
  equal(dad.getItem("settings"), "dad");
  equal(anna.getItem("settings"), "anna");
  // The default profile neither sees the registry nor other profiles.
  deepEqual(keys(dad), ["settings"]);
  deepEqual(keys(anna).sort(), ["prefs.x", "settings"]);
  anna.clear();
  deepEqual(keys(anna), []);
  deepEqual([...raw.map.keys()].sort(), ["settings", registryKey]);
  dad.clear();
  deepEqual([...raw.map.keys()], [registryKey]);
});

test("each profile opens its own databases", async () => {
  const opened: string[] = [];
  const raw = {
    open: (name: string) => (opened.push(name), {}) as IDBOpenDBRequest,
    deleteDatabase: (name: string) =>
      (opened.push(`-${name}`), {}) as IDBOpenDBRequest,
    cmp: () => 0,
    databases: async () => [
      { name: "history", version: 1 },
      { name: "history@anna1", version: 1 },
      { name: "history@other", version: 1 },
    ],
  } as IDBFactory;
  profileIndexedDB(raw, defaultProfileId).open("history", 1);
  profileIndexedDB(raw, "anna1").open("history", 1);
  profileIndexedDB(raw, "anna1").deleteDatabase("history");
  deepEqual(opened, ["history", "history@anna1", "-history@anna1"]);
  deepEqual(
    (await profileIndexedDB(raw, defaultProfileId).databases()).map(
      ({ name }) => name,
    ),
    ["history"],
  );
  deepEqual(
    (await profileIndexedDB(raw, "anna1").databases()).map(({ name }) => name),
    ["history"],
  );
});

test("the theme cookie of the default profile keeps its name", () => {
  equal(themeCookieKey(defaultProfileId), "prefs");
  equal(themeCookieKey("anna1"), "prefs-anna1");
});

test("deleting a profile removes its data and nothing else", async () => {
  const local = new MemoryStorage();
  const session = new MemoryStorage();
  local.setItem("settings", "dad");
  new ProfileStorage(local, "anna1").setItem("settings", "anna");
  new ProfileStorage(session, "anna1").setItem("x", "1");
  const deleted: string[] = [];
  const indexedDB = {
    databases: async () => [{ name: "history@anna1" }, { name: "history" }],
    deleteDatabase: (name: string) => {
      deleted.push(name);
      const request = {} as IDBOpenDBRequest;
      queueMicrotask(() => request.onsuccess?.({} as Event));
      return request;
    },
  } as unknown as IDBFactory;
  const cookies: string[] = [];
  await deleteProfileData("anna1", {
    local,
    session,
    indexedDB,
    cookies: { set: (cookie) => cookies.push(cookie) },
  });
  deepEqual([...local.map.keys()], ["settings"]);
  equal(session.length, 0);
  deepEqual(deleted, ["history@anna1"]);
  isTrue(cookies[0].startsWith("prefs-anna1=;"));
  await rejects(
    deleteProfileData(defaultProfileId, {
      local,
      session: null,
      indexedDB: null,
      cookies: null,
    }),
  );
});

test("installing swaps the storage of the window for the active profile", () => {
  const local = new MemoryStorage();
  writeRegistry(
    local,
    selectProfile(addProfile(readRegistry(local), "Anna", "anna1"), "anna1"),
  );
  const win = {
    localStorage: local,
    sessionStorage: new MemoryStorage(),
    indexedDB: null,
  } as unknown as typeof globalThis;
  equal(installProfiles(win), "anna1");
  win.localStorage.setItem("settings", "anna");
  equal(local.getItem("profile:anna1:settings"), "anna");
  isNull(local.getItem("settings"));
});
