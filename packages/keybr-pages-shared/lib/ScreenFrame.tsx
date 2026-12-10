// Fork addition (not in upstream), see docs/screen-architecture.md.
import { createContext, type ReactNode, useContext } from "react";
import * as styles from "./ScreenFrame.module.less";

export const AppearanceToolContext = createContext<ReactNode>(null);

/**
 * The shared layout of a routed screen: a required title (with optional
 * context such as a breadcrumb), an optional toolbar, the required content,
 * and an optional bottom bar for status and progress. The frame owns the
 * placement of the regions and omits empty ones; the screen owns everything
 * inside them.
 */
export function ScreenFrame({
  title,
  context,
  toolbar,
  includesAppearanceTool = false,
  bottomBar,
  children,
}: {
  readonly title: ReactNode;
  readonly context?: ReactNode;
  readonly toolbar?: ReactNode;
  readonly includesAppearanceTool?: boolean;
  readonly bottomBar?: ReactNode;
  readonly children: ReactNode;
}): ReactNode {
  const tool = useContext(AppearanceToolContext);
  const appearance = includesAppearanceTool ? null : tool;
  // Every region keeps its position among the children, so that adding or
  // removing an optional region never remounts the content.
  return (
    <section className={styles.frame}>
      <header className={styles.header}>
        <div className={styles.heading}>
          {present(context) && <div className={styles.context}>{context}</div>}
          <h1 className={styles.title}>{title}</h1>
        </div>
        {(present(toolbar) || present(appearance)) && (
          <div className={styles.toolbar}>
            {toolbar}
            {appearance}
          </div>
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
