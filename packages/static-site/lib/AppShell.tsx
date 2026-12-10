import { AppearanceToolContext, LoadingProgress } from "@keybr/pages-shared";
import {
  type Focusable,
  HotkeysEnabledContext,
  Icon,
  IconButton,
  PortalContainer,
  Toaster,
} from "@keybr/widget";
import { mdiPaletteOutline } from "@mdi/js";
import { lazy, type ReactNode, Suspense, useEffect, useRef } from "react";
import { useIntl } from "react-intl";
import { useLocation, useNavigate } from "react-router";
import {
  AppearanceNav,
  appearanceSection,
  type Section,
} from "./AppearanceNav.tsx";
import { AppearanceWorkspace } from "./AppearanceWorkspace.tsx";
import * as styles from "./AppShell.module.less";
import { type BuildInfo } from "./build-info.ts";
import { NavMenu } from "./NavMenu.tsx";

const AppearancePage = lazy(() => import("./AppearancePage.tsx"));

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
  const wasOpen = useRef(false);
  const label = useIntl().locale.startsWith("de")
    ? "Darstellung"
    : "Appearance";
  function show(next: Section) {
    void navigate(
      { pathname, search, hash },
      { state: { ...state, appearance: next }, replace: section != null },
    );
  }
  useEffect(() => {
    if (wasOpen.current && !section) tool.current?.focus();
    wasOpen.current = section != null;
  }, [section]);
  return (
    <div
      className={styles.body}
      data-fullscreen-target=""
      onKeyDown={(event) => {
        if (section && event.key === "Escape" && !event.defaultPrevented) {
          event.preventDefault();
          void navigate(-1);
        }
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
          <div hidden={section != null}>
            <HotkeysEnabledContext.Provider value={!section}>
              <AppearanceToolContext.Provider
                value={
                  <IconButton
                    ref={tool}
                    title={label}
                    aria-label={label}
                    icon={<Icon shape={mdiPaletteOutline} />}
                    onClick={() => show("themes")}
                  />
                }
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
    </div>
  );
}
