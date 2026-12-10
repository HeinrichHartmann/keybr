import { createContext, type ReactNode, useContext, useState } from "react";
import * as styles from "./Group.module.less";

export const ExpandedGroupsContext = createContext(false);
export function Group({
  children,
  title,
}: {
  readonly children: ReactNode;
  readonly title: ReactNode;
}) {
  const [visible, setVisible] = useState(useContext(ExpandedGroupsContext));
  return (
    <fieldset className={styles.root}>
      <legend>
        <button
          type="button"
          aria-expanded={visible}
          className={styles.legend}
          onClick={() => {
            setVisible(!visible);
          }}
        >
          {visible ? "\u25BC" : "\u25BA"} {title}
        </button>
      </legend>
      {visible && children}
    </fieldset>
  );
}
