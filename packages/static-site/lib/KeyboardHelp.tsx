import { formatKey, useCommandList, useCommands } from "@keybr/commands";
import { useRef } from "react";
import { useIntl } from "react-intl";
import * as styles from "./AppShell.module.less";

export function KeyboardHelp({ onGuide }: { onGuide: () => void }) {
  const de = useIntl().locale.startsWith("de");
  const label = de ? "Tastenkürzel" : "Keyboard shortcuts";
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const list = useCommandList();
  function open() {
    if (dialog.current?.open) return;
    dialog.current?.showModal();
  }
  useCommands([
    {
      name: "show-shortcuts",
      leader: "oh",
      description: de ? "Tastenkürzel anzeigen" : "Show the keyboard shortcuts",
      keys: ["Ctrl+H"],
      keepFocus: true,
      run: () => {
        returnTo.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        open();
      },
    },
  ]);
  // The cheat sheet is generated from the key bindings of the commands.
  const rows = [
    ...list
      .filter(({ keys }) => keys?.length)
      .map(({ name, keys, description, scope }) => [
        keys!.map(formatKey).join(" / "),
        scope === "typing"
          ? `${description} (${de ? "im Schreibfeld" : "in the typing area"})`
          : description,
        name,
      ]),
    [
      "Ctrl+P",
      de ? "Befehl ausführen" : "Run a command by name",
      "execute-command",
    ],
    [
      "Tab / Shift+Tab",
      de
        ? "Nächstes / vorheriges Bedienelement"
        : "Focus the next / previous control",
      "",
    ],
  ].filter(
    (row, index, all) =>
      all.findIndex((other) => other[2] === row[2]) === index,
  );
  return (
    <>
      <button
        ref={trigger}
        className={styles.helpButton}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        title={`${label} (?)`}
        onPointerDown={() => {
          returnTo.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
        }}
        onClick={(event) => {
          if (event.detail === 0) returnTo.current = trigger.current;
          open();
        }}
      >
        ?
      </button>
      <dialog
        ref={dialog}
        className={styles.helpDialog}
        aria-labelledby="keyboard-help-title"
        onClose={() => {
          (returnTo.current?.isConnected
            ? returnTo.current
            : trigger.current
          )?.focus({ preventScroll: true });
          returnTo.current = null;
        }}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === "Escape") {
            event.preventDefault();
            dialog.current?.close();
          }
        }}
      >
        <h2 id="keyboard-help-title">{label}</h2>
        <dl>
          {rows.map(([key, description, name]) => (
            <div key={name || description} title={name}>
              <dt>
                <kbd>{key}</kbd>
              </dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => {
            dialog.current?.close();
            onGuide();
          }}
        >
          {de ? "Einführung öffnen" : "Open quick guide"}
        </button>
        <button type="button" onClick={() => dialog.current?.close()}>
          {de ? "Schließen" : "Close"}
        </button>
      </dialog>
    </>
  );
}
