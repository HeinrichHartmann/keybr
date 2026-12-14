import {
  CommandLine,
  LeaderMenu,
  onOff,
  useCommandOverlay,
  useCommands,
  useExecute,
} from "@keybr/commands";
import { AppearanceToolContext, LoadingProgress } from "@keybr/pages-shared";
import { booleanProp, Preferences } from "@keybr/settings";
import { COLORS, useTheme } from "@keybr/themes";
import {
  type Focusable,
  HotkeysEnabledContext,
  Icon,
  IconButton,
  PortalContainer,
  Toaster,
} from "@keybr/widget";
import { mdiEyeOutline, mdiPaletteOutline } from "@mdi/js";
import {
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { useLocation, useNavigate } from "react-router";
import {
  AppearanceNav,
  appearanceSection,
  type Section,
} from "./AppearanceNav.tsx";
import { AppearanceWorkspace, useAppearance } from "./AppearanceWorkspace.tsx";
import * as styles from "./AppShell.module.less";
import { type BuildInfo } from "./build-info.ts";
import { GettingStarted } from "./GettingStarted.tsx";
import { KeyboardHelp } from "./KeyboardHelp.tsx";
import { LanguageCommands } from "./LanguageSwitch.tsx";
import { NavMenu } from "./NavMenu.tsx";
import { ProfileCommands } from "./ProfileCommands.tsx";
import { ProfileMenu } from "./ProfileMenu.tsx";

const AppearancePage = lazy(() => import("./AppearancePage.tsx"));
const handsFreeProp = booleanProp("prefs.practice.handsFree", true);
const seenGuide = booleanProp("static-site.guide.seen", false);

function ThemePicker() {
  const { color } = useTheme();
  const { workspace, select } = useAppearance();
  const de = useIntl().locale.startsWith("de");
  return (
    <select
      className={styles.themePicker}
      data-guide-target="theme"
      aria-label={de ? "Design" : "Theme"}
      title={de ? "Ein Farbdesign auswählen." : "Choose a color theme."}
      value={workspace.custom ? "custom" : color}
      onChange={(event) => select(event.currentTarget.value)}
    >
      {[...COLORS].map(({ id, name }) => (
        <option key={id} value={id}>
          {id === "custom"
            ? de
              ? "Eigenes Design"
              : "Custom"
            : id === "music" && de
              ? "Musik"
              : name}
        </option>
      ))}
    </select>
  );
}

/** Theme commands; needs the appearance workspace. */
function ThemeCommands() {
  const { select, workspace } = useAppearance();
  const { color } = useTheme();
  const de = useIntl().locale.startsWith("de");
  const ids = [...COLORS].map(({ id }) => id);
  useCommands([
    {
      name: "set-theme",
      leader: "st",
      description: de ? "Farbdesign wählen" : "Choose a color theme",
      argument: {
        label: de ? "Design" : "theme",
        values: () => ids,
        current: workspace.custom ? "custom" : color,
      },
      run: (id) => {
        if (id && ids.includes(id)) select(id);
      },
    },
  ]);
  return null;
}

/**
 * Mounted once around the routes: the persistent navigation, the main
 * landmark that holds the active screen, and the shared overlay hosts.
 */
export function AppShell({
  children,
  buildInfo,
}: {
  readonly children: ReactNode;
  readonly buildInfo?: BuildInfo;
}) {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const section = appearanceSection(state?.appearance);
  const tool = useRef<Focusable>(null);
  const [handsFree, setHandsFree] = useState(() =>
    Preferences.get(handsFreeProp),
  );
  const [faded, setFaded] = useState(false);
  const [guide, setGuide] = useState<number | null>(() =>
    Preferences.get(seenGuide) ? null : 0,
  );
  const wasOpen = useRef(false);
  const de = useIntl().locale.startsWith("de");
  const label = de ? "Darstellung" : "Appearance";
  const handsFreeLabel = de ? "Beim Tippen ausblenden" : "Hands-free mode";
  function show(next: Section) {
    void navigate(
      { pathname, search, hash },
      { state: { ...state, appearance: next }, replace: section != null },
    );
  }
  const execute = useExecute();
  // The controls show while Ctrl+P or Ctrl+J is open, so a change is visible.
  const overlay = useCommandOverlay();
  const setHandsFreeMode = (on: boolean) => {
    Preferences.set(handsFreeProp, on);
    setHandsFree(on);
    setFaded(false);
  };
  useCommands([
    {
      name: "close-appearance",
      leader: "",
      description: de
        ? "Darstellung schließen"
        : "Close the appearance settings",
      keys: ["Escape"],
      priority: 10,
      keepFocus: true,
      enabled: section != null,
      run: () => void navigate(-1),
    },
    {
      name: "open-appearance",
      leader: "oa",
      description: de ? "Darstellung anpassen" : "Open the appearance settings",
      enabled: section == null,
      keepFocus: true,
      run: () => show("themes"),
    },
    {
      name: "set-hands-free",
      leader: "sa",
      description: de
        ? "Navigation beim Tippen ausblenden"
        : "Hide navigation and toolbar while typing",
      argument: onOff(handsFree),
      run: (value) => value && setHandsFreeMode(value === "on"),
    },
    {
      name: "toggle-hands-free",
      hidden: true,
      description: de
        ? "Navigation beim Tippen ausblenden ein/aus"
        : "Hide navigation and toolbar while typing on/off",
      run: () => setHandsFreeMode(!handsFree),
    },
  ]);
  useEffect(() => {
    if (wasOpen.current && !section) tool.current?.focus();
    wasOpen.current = section != null;
  }, [section]);
  return (
    <div
      className={styles.body}
      data-fullscreen-target=""
      data-faded={handsFree && faded && !section && !overlay ? "" : undefined}
      onInputCapture={
        handsFree && !faded
          ? (event) => {
              if (
                event.target instanceof HTMLTextAreaElement &&
                event.target.closest("[data-practice-passage]")
              )
                setFaded(true);
            }
          : undefined
      }
      onPointerMove={faded ? () => setFaded(false) : undefined}
      onPointerDownCapture={faded ? () => setFaded(false) : undefined}
      onBlurCapture={faded ? () => setFaded(false) : undefined}
      onKeyDown={(event) => {
        if (faded && (event.key === "Escape" || event.key === "Tab"))
          setFaded(false);
      }}
    >
      <nav className={styles.nav} aria-label={section ? label : undefined}>
        {section ? (
          <AppearanceNav section={section} show={show} />
        ) : (
          <NavMenu buildInfo={buildInfo} />
        )}
      </nav>
      <main className={styles.main}>
        <AppearanceWorkspace>
          <ThemeCommands />
          <ProfileCommands />
          <LanguageCommands />
          <div hidden={section != null}>
            <HotkeysEnabledContext.Provider value={!section}>
              <AppearanceToolContext.Provider
                value={{
                  handsFree: (
                    <IconButton
                      title={
                        de
                          ? "Navigation und Werkzeuge beim Tippen ausblenden."
                          : "Hide navigation and toolbar controls while typing."
                      }
                      aria-label={handsFreeLabel}
                      aria-pressed={handsFree}
                      icon={<Icon shape={mdiEyeOutline} />}
                      onClick={() => execute("toggle-hands-free")}
                    />
                  ),
                  // Not on own texts: the scratch pad and the Custom shelf.
                  picker:
                    pathname === "/scratch" ||
                    pathname.startsWith("/custom/") ? null : (
                      <ThemePicker />
                    ),
                  profile: <ProfileMenu />,
                  settings: (
                    <IconButton
                      ref={tool}
                      title={
                        de
                          ? "Darstellung anpassen."
                          : "Open appearance settings."
                      }
                      aria-label={label}
                      icon={<Icon shape={mdiPaletteOutline} />}
                      onClick={() => execute("open-appearance")}
                    />
                  ),
                }}
              >
                {children}
              </AppearanceToolContext.Provider>
            </HotkeysEnabledContext.Provider>
          </div>
          {section && (
            <Suspense fallback={<LoadingProgress />}>
              <AppearancePage
                title={label}
                section={section}
                show={show}
                close={() => void navigate(-1)}
              />
            </Suspense>
          )}
        </AppearanceWorkspace>
      </main>
      <div className={styles.overlays}>
        <PortalContainer />
        <Toaster />
      </div>
      {guide != null && !section && (
        <GettingStarted
          step={guide}
          move={setGuide}
          close={() => {
            Preferences.set(seenGuide, true);
            setGuide(null);
          }}
        />
      )}
      <CommandLine
        placeholder={de ? "Befehl eingeben" : "Type a command"}
        noMatch={de ? "Kein passender Befehl" : "No such command"}
        description={de ? "Befehl ausführen" : "Run a command by name"}
      />
      <LeaderMenu locale={de ? "de" : "en"} />
      <KeyboardHelp onGuide={() => setGuide(0)} />
    </div>
  );
}
