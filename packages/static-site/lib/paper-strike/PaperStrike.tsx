import "@fontsource/special-elite/latin-400.css";
import { useEffect, useRef, useState } from "react";
import scanUrl from "../../../keybr-themes/assets/bg-typescript-paper.png";
import * as styles from "./PaperStrike.module.less";
import { createRenderer, stampFont } from "./renderer.ts";

export default function PaperStrike() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const renderer = useRef<ReturnType<typeof createRenderer> | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    input.current?.focus();
    let active = true;
    const scan = new Image();
    scan.src = scanUrl;
    void Promise.all([scan.decode(), document.fonts.load(stampFont)])
      .then(() => {
        if (active && canvas.current) {
          renderer.current = createRenderer(canvas.current, scan);
          renderer.current.setText(input.current?.value ?? "");
        }
      })
      .catch((cause: Error) => {
        if (active) setError(cause.message);
      });
    return () => {
      active = false;
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);

  function commit(field: HTMLInputElement) {
    renderer.current?.setText(field.value);
  }
  return (
    <main className={styles.sheet}>
      <canvas ref={canvas} aria-hidden="true" />
      <input
        ref={input}
        aria-label="Type on the paper"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        onInput={(event) => {
          if (!(event.nativeEvent as InputEvent).isComposing)
            commit(event.currentTarget);
        }}
        onCompositionEnd={(event) => commit(event.currentTarget)}
      />
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
