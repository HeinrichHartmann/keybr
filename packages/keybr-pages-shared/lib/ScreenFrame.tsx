// Fork addition (not in upstream), see docs/screen-architecture.md.
import { createContext, type ReactNode, useContext } from "react";
import * as styles from "./ScreenFrame.module.less";

export const AppearanceToolContext = createContext<{
  readonly handsFree?: ReactNode;
  readonly picker: ReactNode;
  readonly settings: ReactNode;
  /** The avatar of the person typing, at the top right. */
  readonly profile?: ReactNode;
} | null>(null);

/**
 * Shown at the very top of the screen frame, above the title, for example
 * the "Who is typing?" selector of the profile page.
 */
export const ScreenPrefaceContext = createContext<ReactNode>(null);

/**
 * The shared layout of a routed screen: a required title (with optional
 * context such as a breadcrumb), an optional toolbar, the required content,
 * and an optional bottom bar for status and progress. The frame owns the
 * placement of the regions and omits empty ones; the screen owns everything
 * inside them.
 */
export function ScreenFrame({
  className,
  title,
  titleActions,
  context,
  toolbar,
  includesAppearanceTool = false,
  bottomBar,
  children,
}: {
  readonly className?: string;
  readonly title: ReactNode;
  readonly titleActions?: ReactNode;
  readonly context?: ReactNode;
  readonly toolbar?: ReactNode;
  readonly includesAppearanceTool?: boolean;
  readonly bottomBar?: ReactNode;
  readonly children: ReactNode;
}): ReactNode {
  const tool = useContext(AppearanceToolContext);
  const preface = useContext(ScreenPrefaceContext);
  const appearance = includesAppearanceTool ? null : tool;
  const heading = (
    <div className={styles.heading}>
      {present(context) && <div className={styles.context}>{context}</div>}
      <h1 className={styles.title}>{title}</h1>
    </div>
  );
  // Every region keeps its position among the children, so that adding or
  // removing an optional region never remounts the content.
  return (
    <section className={[styles.frame, className].filter(Boolean).join(" ")}>
      {present(preface) && <div className={styles.preface}>{preface}</div>}
      <header className={styles.header}>
        {present(titleActions) ? (
          <div className={styles.titleRow}>
            {heading}
            <div className={styles.titleActions}>{titleActions}</div>
          </div>
        ) : (
          heading
        )}
        {(present(toolbar) || appearance != null) && (
          <div className={styles.toolbar}>
            {toolbar}
            {appearance?.picker}
            {appearance?.settings}
            {appearance?.profile}
          </div>
        )}
        {appearance == null && present(tool?.profile) && (
          <div className={styles.toolbar}>{tool?.profile}</div>
        )}
      </header>
      <div className={styles.content}>{children}</div>
      {present(bottomBar) && (
        <div className={styles.bottomBar}>{bottomBar}</div>
      )}
    </section>
  );
}

function present(node: ReactNode): boolean {
  return node != null && node !== false && node !== "";
}
