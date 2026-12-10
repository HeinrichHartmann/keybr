// Fork addition (not in upstream), see docs/screen-architecture.md.
import { type ReactNode } from "react";
import * as styles from "./ScreenFrame.module.less";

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
  bottomBar,
  children,
}: {
  readonly title: ReactNode;
  readonly context?: ReactNode;
  readonly toolbar?: ReactNode;
  readonly bottomBar?: ReactNode;
  readonly children: ReactNode;
}): ReactNode {
  // Every region keeps its position among the children, so that adding or
  // removing an optional region never remounts the content.
  return (
    <section className={styles.frame}>
      <header className={styles.header}>
        <div className={styles.heading}>
          {present(context) && <div className={styles.context}>{context}</div>}
          <h1 className={styles.title}>{title}</h1>
        </div>
        {present(toolbar) && <div className={styles.toolbar}>{toolbar}</div>}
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
