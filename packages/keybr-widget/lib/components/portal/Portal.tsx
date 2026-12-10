import { createContext, type ReactNode, useContext } from "react";
import { createPortal } from "react-dom";
import { querySelector } from "../../utils/query.ts";
import * as styles from "./Portal.module.less";

/** Popovers inside a native modal must stay in the same top-layer subtree. */
export const PortalTargetContext = createContext<HTMLElement | null>(null);

export function Portal({
  children,
  key,
}: {
  readonly children: ReactNode;
  readonly key?: null | string;
}): ReactNode {
  return createPortal(
    children,
    useContext(PortalTargetContext) ?? PortalContainer.query(),
    key,
  );
}

export function PortalContainer(): ReactNode {
  return <div id={PortalContainer.id} />;
}

PortalContainer.id = styles.root;

PortalContainer.query = () => querySelector(`#${PortalContainer.id}`);
