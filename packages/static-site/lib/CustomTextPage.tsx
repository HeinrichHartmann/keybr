import { useEffect, useRef } from "react";
import { useIntl } from "react-intl";
import * as styles from "./CustomTextPage.module.less";
import { getShellStrings } from "./strings.ts";

export function CustomTextPage() {
  const strings = getShellStrings(useIntl().locale);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  return (
    <section className={styles.page}>
      <h1>{strings.customText}</h1>
      <textarea
        ref={input}
        className={styles.paste}
        aria-label={strings.pasteText}
        placeholder={strings.pasteText}
      />
      <section className={styles.history}>
        <h2>{strings.pastTexts}</h2>
        <p>{strings.noPastTexts}</p>
      </section>
    </section>
  );
}
