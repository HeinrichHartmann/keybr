import { isStrayTypingKey, useCommands } from "@keybr/commands";
import { matchingProps, type ReadingPosition } from "@keybr/lesson";
import { useSettings } from "@keybr/settings";
import { HardMode, type TextInput } from "@keybr/textinput";
import { TextArea } from "@keybr/textinput-ui";
import { HotkeysEnabledContext, useWindowEvent } from "@keybr/widget";
import {
  type ComponentProps,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
} from "react";
import { useIntl } from "react-intl";
import { PracticeFrameContext } from "./frame.ts";
import * as studio from "./Studio.module.less";

export function PracticePassage({
  id,
  keyboardVisible = false,
  poem,
  size = "X2",
  band,
  finished = false,
  preview = false,
  focusRef,
  retry,
  onPreviousPassage,
  onNextPassage,
  bookPosition,
  ...props
}: ComponentProps<typeof TextArea> & {
  id?: string;
  keyboardVisible?: boolean;
  band?: ReactNode;
  finished?: boolean;
  retry?: TextInput["retry"];
  onPreviousPassage?: (() => void) | null;
  onNextPassage?: () => void;
  bookPosition?: ReadingPosition;
}) {
  const { readingPosition, jumpToChapter } = useContext(PracticeFrameContext);
  const position = bookPosition ?? readingPosition;
  const slotRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!retry) return;
    const passage = textRef.current!;
    const bandInk =
      retry.mode === HardMode.Lesson
        ? "[data-typing-band] :is(strong, [data-distance])"
        : "[data-typing-band] strong";
    const targets = passage.querySelectorAll<HTMLElement>(
      `[data-retry-word] > span:not([aria-hidden]), ${bandInk}`,
    );
    const animations = Array.from(targets, (target) =>
      target.animate([{ color: "#dc282d" }, {}], {
        duration: 350,
        easing: "ease-out",
      }),
    );
    return () => animations.forEach((animation) => animation.cancel());
  }, [retry]);
  const enabled = useContext(HotkeysEnabledContext);
  const { settings } = useSettings();
  const de = useIntl().locale.startsWith("de");
  const chapters =
    !preview &&
    !props.demo &&
    jumpToChapter &&
    position &&
    position.chapters > 1
      ? position
      : null;
  useCommands(
    preview || props.demo
      ? []
      : [
          {
            name: "previous-chapter",
            leader: "nb",
            description: de
              ? "Vorheriges Kapitel"
              : "Go to the previous chapter",
            keys: ["Ctrl+Shift+Comma"],
            enabled: chapters != null && chapters.chapter > 1,
            run: () => chapters && jumpToChapter?.(chapters.chapter - 1),
          },
          {
            name: "next-chapter",
            leader: "nf",
            description: de ? "Nächstes Kapitel" : "Go to the next chapter",
            keys: ["Ctrl+Shift+Period"],
            enabled: chapters != null && chapters.chapter < chapters.chapters,
            run: () => chapters && jumpToChapter?.(chapters.chapter + 1),
          },
          {
            name: "chapter-start",
            leader: "ns",
            description: de
              ? "Zurück zum Kapitelanfang"
              : "Go back to the start of the chapter",
            enabled: jumpToChapter != null && position != null,
            run: () => position && jumpToChapter?.(position.chapter),
          },
        ],
  );
  const showCapitals = !preview && settings.get(matchingProps.showCapitals);
  useWindowEvent(
    "keydown",
    (event) => {
      if (
        preview ||
        finished ||
        props.demo ||
        !enabled ||
        !focusRef?.current ||
        !isStrayTypingKey(event) ||
        !slotRef.current?.getClientRects().length
      )
        return;
      // Move focus before the browser delivers this key's native input event.
      focusRef.current.focus();
    },
    true,
  );
  useLayoutEffect(() => {
    if (keyboardVisible) return;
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
      lesson.style.removeProperty("--passage-offset");
    };
  }, [preview, keyboardVisible]);
  return (
    <div
      ref={slotRef}
      id={id}
      className={studio.lesson}
      data-poetry={poem ? true : undefined}
      data-capitals={showCapitals || undefined}
      lang={props.settings.language.id}
      data-focus-band={band ? "" : undefined}
      data-practice-passage={preview || props.demo ? undefined : ""}
      data-chapter-navigation={
        jumpToChapter && position && position.chapters > 1 ? "" : undefined
      }
    >
      <div ref={textRef} className={studio.text}>
        <TextArea
          {...props}
          focusRef={focusRef}
          preview={preview}
          poem={poem && { ...poem, showCapitals }}
          size={size}
        />
        {band}
      </div>
    </div>
  );
}
