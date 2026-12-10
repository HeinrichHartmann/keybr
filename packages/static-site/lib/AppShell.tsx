import { PortalContainer, Toaster } from "@keybr/widget";
import { type ReactNode } from "react";
import { AppearanceProvider } from "./AppearanceProvider.tsx";
import * as styles from "./AppShell.module.less";
import { type BuildInfo } from "./build-info.ts";
import { TypingFontProvider } from "./FontMenu.tsx";
import { NavMenu } from "./NavMenu.tsx";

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
  return (
    <div className={styles.body}>
      <nav className={styles.nav}>
        <NavMenu buildInfo={buildInfo} />
      </nav>
      <main className={styles.main}>
        <TypingFontProvider>
          <AppearanceProvider>{children}</AppearanceProvider>
        </TypingFontProvider>
      </main>
      <div className={styles.overlays}>
        <PortalContainer />
        <Toaster />
      </div>
    </div>
  );
}
