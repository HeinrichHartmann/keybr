import { type Font } from "@keybr/textinput";
import { useMemo } from "react";
import * as styles from "./Studio.module.less";

export function FocusBand({
  text,
  position,
  direction,
  font,
}: {
  text: string;
  position: number;
  direction: "ltr" | "rtl";
  font: Font;
}) {
  const words = useMemo(() => {
    let offset = 0;
    return Array.from(text.matchAll(/\s+|\S+/gu), ([part]) => {
      offset += [...part].length;
      return { text: part, end: offset };
    }).filter((part) => /\S/u.test(part.text));
  }, [text]);
  // Keep the finished word centered until its separating space is typed.
  const next = words.findIndex(({ end }) => end >= position);
  const index = next === -1 ? words.length - 1 : next;
  const neighbors = (offsets: readonly number[]) =>
    offsets.map((offset) => {
      const word = words[index + offset];
      return (
        word && (
          <span key={offset} data-distance={Math.abs(offset)}>
            {word.text}
          </span>
        )
      );
    });
  return (
    <div
      className={styles.band}
      data-typing-band=""
      style={font.cssProperties}
      dir={direction}
      aria-hidden="true"
    >
      <div className={styles.before}>{neighbors([-3, -2, -1])}</div>
      <strong className={styles.word}>{words[index]?.text}</strong>
      <div className={styles.after}>{neighbors([1, 2, 3])}</div>
    </div>
  );
}
