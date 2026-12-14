import { HotkeysEnabledContext } from "@keybr/widget";
import {
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  type Command,
  commandOverlay,
  commands as registry,
  installKeyBindings,
} from "./registry.ts";

/**
 * Registers the commands of a component while it is mounted. The commands
 * may be recreated on every render: `run` always calls the latest closure,
 * and the registry only changes when a name, key, description or the enabled
 * state changes. Inside a hidden screen (`HotkeysEnabledContext` false) the
 * commands are not registered.
 */
export function useCommands(commands: readonly Command[]): void {
  const active = useContext(HotkeysEnabledContext);
  const latest = useRef(commands);
  latest.current = commands;
  const signature = active
    ? JSON.stringify(commands.map(({ run, ...rest }) => rest))
    : "";
  useLayoutEffect(() => {
    if (!signature) return;
    installKeyBindings();
    return registry.add(
      latest.current.map((command, index) => ({
        ...command,
        run: (argument?: string) => latest.current[index]?.run(argument),
      })),
    );
  }, [signature]);
}

/** The available commands, updated as screens register and remove them. */
export function useCommandList(): readonly Command[] {
  return useSyncExternalStore(registry.subscribe, registry.list, registry.list);
}

/** Runs a command by name. */
export function useExecute(): (name: string, argument?: string) => void {
  return useMemo(
    () => (name: string, argument?: string) =>
      void registry.execute(name, argument),
    [],
  );
}

/** Whether the command line or the leader menu is open. */
export function useCommandOverlay(): boolean {
  return useSyncExternalStore(
    commandOverlay.subscribe,
    commandOverlay.isOpen,
    commandOverlay.isOpen,
  );
}
