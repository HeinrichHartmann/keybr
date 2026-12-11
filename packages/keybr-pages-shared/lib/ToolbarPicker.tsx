import {
  Button,
  type Focusable,
  Icon,
  IconButton,
  Popover,
} from "@keybr/widget";
import { type ReactNode, useEffect, useRef, useState } from "react";

/** An anchored disclosure for toolbar controls, separate from passage hotkeys. */
export function ToolbarPicker({
  label,
  help,
  value,
  icon,
  children,
}: {
  label: string;
  help?: string;
  value?: string;
  icon: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<Focusable>(null);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const Trigger = value ? Button : IconButton;
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const dismiss = (event: Event) => {
      if (
        event.target instanceof Node &&
        !root.current?.contains(event.target) &&
        !panel.current?.contains(event.target)
      )
        setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [open]);
  return (
    <div
      ref={root}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (open && event.key === "Escape") {
          event.preventDefault();
          close();
        }
      }}
    >
      <Popover
        open={open}
        offset={4}
        anchor={
          <Trigger
            ref={trigger}
            title={help ?? label}
            aria-label={label}
            aria-expanded={open}
            icon={<Icon shape={icon} />}
            label={value}
            onClick={() => setOpen(!open)}
          />
        }
      >
        <div ref={panel} tabIndex={-1} role="group" aria-label={label}>
          {children(close)}
        </div>
      </Popover>
    </div>
  );
}
