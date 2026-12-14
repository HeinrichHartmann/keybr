import { useCommands } from "@keybr/commands";
import { Pages } from "@keybr/pages-shared";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router";
import {
  rawStorage,
  readRegistry,
  selectProfile,
  writeRegistry,
} from "./profiles.ts";
import { profileName } from "./ProfilesPage.tsx";
import { getShellStrings } from "./strings.ts";

/** Reloads the app, so that every part reads the new profile's storage. */
function reloadApp() {
  window.location.hash = "#/";
  window.location.reload();
}

/**
 * Commands to switch the person who is typing, without key bindings:
 * `set-profile <name>` (Ctrl+J s u) and `open-profiles` (Ctrl+J o p).
 */
export function ProfileCommands({
  reload = reloadApp,
}: {
  readonly reload?: () => void;
}) {
  const { locale } = useIntl();
  const de = locale.startsWith("de");
  const strings = getShellStrings(locale);
  const navigate = useNavigate();
  const raw = rawStorage();
  const registry = readRegistry(raw.local);
  const names = registry.profiles.map((profile) =>
    profileName(profile, strings),
  );
  const current = registry.profiles.find(({ id }) => id === registry.current);
  useCommands([
    {
      name: "set-profile",
      leader: "su",
      description: de
        ? "Wer tippt? Profil wechseln"
        : "Who is typing? Switch profile",
      enabled: raw.local != null && registry.profiles.length > 1,
      argument: {
        label: de ? "Profil" : "profile",
        values: () => names,
        current: profileName(current, strings),
      },
      run: (name) => {
        const index = names.indexOf(name ?? "");
        const profile = registry.profiles[index];
        if (profile == null || raw.local == null) return;
        if (profile.id === registry.current) return;
        writeRegistry(raw.local, selectProfile(registry, profile.id));
        reload();
      },
    },
    {
      name: "open-profiles",
      leader: "op",
      description: de
        ? "Profile verwalten (Wer tippt?)"
        : "Manage profiles (Who is typing?)",
      keepFocus: true,
      run: () => void navigate(Pages.profile.path),
    },
  ]);
  return null;
}
