import {
  alignToAnchor,
  getBoundingBox,
  getScreenSize,
  placeElement,
} from "@keybr/widget";
import { useLayoutEffect, useRef } from "react";
import { useIntl } from "react-intl";
import * as styles from "./AppShell.module.less";

const steps = [
  [
    "language",
    "Choose a language",
    "Use the language selector in the navigation for English, German, or Latin. Preferences offers more typing languages and keyboard layouts.",
    "Sprache wählen",
    "In der Navigation stehen Englisch, Deutsch und Latein zur Wahl. Weitere Schreibsprachen und Tastaturbelegungen findest du in den Einstellungen.",
  ],
  [
    "text",
    "Find something to type",
    "Guided lessons train individual keys. Open the Library for books, poems, and songs, or paste your own passage under Custom Text.",
    "Lesestoff finden",
    "Geführte Lektionen trainieren einzelne Tasten. In der Bibliothek findest du Bücher, Gedichte und Lieder. Unter Eigener Text kannst du etwas einfügen.",
  ],
  [
    "theme",
    "Choose your theme",
    "Choose a theme in the practice toolbar. The eye button hides the controls while you type.",
    "Wähle dein Design",
    "Wähle ein Design in der Übungsleiste. Mit dem Augensymbol blendest du die Bedienelemente beim Tippen aus.",
  ],
  [
    "modes",
    "Set your practice rules",
    "Use the comma and letter-case buttons to skip punctuation or accept lowercase. The repeat button cycles through retry word, retry lesson, and off.",
    "Übungsregeln wählen",
    "Mit den Komma- und Buchstabentasten kannst du Satzzeichen überspringen oder Kleinbuchstaben zulassen. Die Wiederholungstaste wechselt zwischen Wort wiederholen, Lektion wiederholen und Aus.",
  ],
] as const;

export function GettingStarted({
  step,
  move,
  close,
}: {
  step: number;
  move: (step: number) => void;
  close: () => void;
}) {
  const de = useIntl().locale.startsWith("de");
  const [target, title, body, deTitle, deBody] = steps[step];
  const card = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const guide = card.current!;
    const marker = ring.current!;
    let anchor: HTMLElement | null = null;
    function place() {
      if (!anchor) {
        marker.hidden = true;
        placeElement(guide, { right: 12, bottom: 52 });
        return;
      }
      const box = getBoundingBox(anchor);
      const size = getBoundingBox(guide);
      const screen = getScreenSize();
      const margin = 8;
      const sidebar = target === "language" || target === "text";
      const [pos] = alignToAnchor(size, box, screen, {
        position:
          sidebar && screen.width - box.right >= size.width + 24
            ? "inline-end"
            : "auto",
        offset: 14,
        screenMargin: margin,
      });
      placeElement(guide, {
        left: Math.max(
          margin,
          Math.min(pos.left!, screen.width - size.width - margin),
        ),
        top: Math.max(
          margin,
          Math.min(pos.top!, screen.height - size.height - margin),
        ),
      });
      marker.hidden =
        !box.width ||
        !box.height ||
        box.bottom <= 0 ||
        box.top >= screen.height;
      placeElement(marker, {
        left: box.left - 4,
        top: box.top - 4,
        width: box.width + 8,
        height: box.height + 8,
      });
    }
    const resize = new ResizeObserver(place);
    resize.observe(guide);
    function bind() {
      const next = document.querySelector<HTMLElement>(
        `[data-guide-target="${target}"]`,
      );
      if (next !== anchor) {
        if (anchor) resize.unobserve(anchor);
        anchor = next;
        if (anchor) {
          anchor.scrollIntoView?.({ block: "nearest", inline: "nearest" });
          resize.observe(anchor);
        }
      }
      place();
    }
    bind();
    // The practice toolbar can arrive after the guide, when a lesson finishes loading.
    const observer = new MutationObserver(bind);
    observer.observe(guide.parentElement!, { childList: true, subtree: true });
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [target]);
  return (
    <>
      <div
        hidden={true}
        ref={ring}
        className={styles.guideRing}
        aria-hidden="true"
      />
      <aside
        ref={card}
        className={styles.guide}
        data-guide-step={target}
        aria-label={de ? "Kurze Einführung" : "Getting started"}
      >
        <div aria-live="polite">
          <small>
            {de ? "Kurze Einführung" : "Getting started"} · {step + 1}/
            {steps.length}
          </small>
          <h2>{de ? deTitle : title}</h2>
          <p>{de ? deBody : body}</p>
        </div>
        <footer>
          {step > 0 && (
            <button type="button" onClick={() => move(step - 1)}>
              {de ? "Zurück" : "Back"}
            </button>
          )}
          {step < steps.length - 1 && (
            <button type="button" onClick={() => move(step + 1)}>
              {de ? "Weiter" : "Next"}
            </button>
          )}
          <button type="button" onClick={close}>
            {step === steps.length - 1
              ? de
                ? "Fertig"
                : "Done"
              : de
                ? "Überspringen"
                : "Skip guide"}
          </button>
        </footer>
      </aside>
    </>
  );
}
