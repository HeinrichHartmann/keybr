import { PortalContainer, Toaster } from "@keybr/widget";
import { type ReactNode } from "react";
import { type BuildInfo } from "./build-info.ts";
import { NavMenu } from "./NavMenu.tsx";
import * as styles from "./Template.module.less";

export function Template({
  children,
  buildInfo,
}: {
  readonly children: ReactNode;
  readonly buildInfo?: BuildInfo;
}) {
  return (
    <div className={styles.body}>
      <main className={styles.main}>
        {children}
        <PortalContainer />
        <Toaster />
      </main>
      <nav className={styles.nav}>
        <NavMenu buildInfo={buildInfo} />
      </nav>
    </div>
  );
}
