import { type Font } from "@keybr/textinput";
import { useLayoutEffect, useMemo, useRef } from "react";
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
  const track = useRef<HTMLDivElement>(null);
  const previous = useRef({ words, index });
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = { words, index };
    if (
      from.words !== words ||
      Math.abs(index - from.index) !== 1 ||
      !window.matchMedia?.("(prefers-reduced-motion: no-preference)").matches
    )
      return;
    const forward = index > from.index;
    const offset = forward === (direction === "ltr") ? "0.55em" : "-0.55em";
    const slide = track.current!.animate(
      [{ transform: `translateX(${offset})` }, { transform: "translateX(0)" }],
      { duration: 220, easing: "ease-out" },
    );
    return () => slide.cancel();
  }, [words, index, direction]);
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
      <div className={styles.bandTrack} ref={track}>
        <div className={styles.before}>{neighbors([-3, -2, -1])}</div>
        <strong className={styles.word}>{words[index]?.text}</strong>
        <div className={styles.after}>{neighbors([1, 2, 3])}</div>
      </div>
    </div>
  );
}
