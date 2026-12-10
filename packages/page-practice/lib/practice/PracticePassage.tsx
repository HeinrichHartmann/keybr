import { Preferences } from "@keybr/settings";
import { TextArea } from "@keybr/textinput-ui";
import { type ComponentProps, useLayoutEffect, useRef } from "react";
import { propView, View } from "./keyboard-visibility.tsx";
import * as studio from "./Studio.module.less";

export function PracticePassage({
  id,
  view = Preferences.get(propView),
  preview = false,
  ...props
}: Omit<ComponentProps<typeof TextArea>, "size"> & {
  id?: string;
  view?: View;
}) {
  const slotRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const lesson = slotRef.current!;
    const passage = textRef.current!;
    // Center on the viewport without overlapping surrounding controls.
    const align = () => {
      const slot = lesson.getBoundingClientRect();
      if (!slot.height) return;
      const top = slot.top + window.scrollY;
      if (preview)
        lesson.style.minBlockSize = `${Math.max(0, window.innerHeight - 2 * top)}px`;
      const center = top + slot.height / 2;
      const space = Math.max(
        0,
        (slot.height - passage.getBoundingClientRect().height) / 2,
      );
      const offset = Math.max(
        -space,
        Math.min(space, window.innerHeight / 2 - center),
      );
      lesson.style.setProperty("--passage-offset", `${offset}px`);
    };
    const observer = new ResizeObserver(align);
    observer.observe(lesson);
    observer.observe(passage);
    observer.observe(document.body);
    window.addEventListener("resize", align);
    align();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", align);
    };
  }, [preview]);
  return (
    <div ref={slotRef} id={id} className={studio.lesson}>
      <div ref={textRef} className={studio.text}>
        <TextArea
          {...props}
          preview={preview}
          size={
            view === View.Normal ? "X0" : view === View.Compact ? "X1" : "X2"
          }
        />
      </div>
    </div>
  );
}
