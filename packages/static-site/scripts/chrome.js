// Minimal headless Chrome driver over the DevTools protocol, using only Node
// built-ins (child_process, fetch, global WebSocket). Design decision D13.2.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const defaultChromePath =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Launches headless Chrome with a fixed profile directory (reused between
 * runs, so that profiles do not accumulate) and connects to its first page.
 */
export async function launchChrome({
  chromePath = process.env.CHROME_PATH ?? defaultChromePath,
} = {}) {
  if (!existsSync(chromePath)) {
    throw new Error(
      `Chrome not found at "${chromePath}". Set CHROME_PATH to a Chrome or Chromium executable (environment problem).`,
    );
  }
  const profile = join(tmpdir(), "keybr-static-site-check-profile");
  mkdirSync(profile, { recursive: true });
  const portFile = join(profile, "DevToolsActivePort");
  if (existsSync(portFile)) {
    unlinkSync(portFile);
  }
  const child = spawn(
    chromePath,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "--disable-extensions",
      "--lang=en-US",
      "--window-size=1280,900",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let exited = false;
  child.once("exit", () => {
    exited = true;
  });
  child.once("error", () => {
    exited = true;
  });

  const close = async () => {
    if (!exited) {
      child.kill("SIGTERM");
      for (let i = 0; i < 50 && !exited; i++) {
        await sleep(100);
      }
      if (!exited) {
        child.kill("SIGKILL");
      }
    }
  };

  try {
    let port = null;
    for (let i = 0; i < 100 && port == null; i++) {
      if (exited) {
        throw new Error("Chrome exited during startup (environment problem).");
      }
      if (existsSync(portFile)) {
        port = Number(readFileSync(portFile, "utf-8").split("\n")[0]);
      } else {
        await sleep(100);
      }
    }
    if (port == null) {
      throw new Error("Chrome did not report its debugging port in time.");
    }
    let wsUrl = null;
    for (let i = 0; i < 50 && wsUrl == null; i++) {
      const list = await (
        await fetch(`http://127.0.0.1:${port}/json/list`)
      ).json();
      wsUrl =
        list.find(({ type }) => type === "page")?.webSocketDebuggerUrl ?? null;
      if (wsUrl == null) {
        await sleep(100);
      }
    }
    if (wsUrl == null) {
      throw new Error("Chrome did not offer a page target.");
    }
    const cdp = await connect(wsUrl);
    return {
      ...cdp,
      close: async () => {
        cdp.disconnect();
        await close();
      },
    };
  } catch (err) {
    await close();
    throw err;
  }
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener(
      "error",
      () => reject(new Error("CDP connect failed")),
      {
        once: true,
      },
    );
  });
  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener("message", ({ data }) => {
    const message = JSON.parse(String(data));
    if (message.id != null) {
      const entry = pending.get(message.id);
      pending.delete(message.id);
      if (message.error != null) {
        entry?.reject(new Error(`${entry.method}: ${message.error.message}`));
      } else {
        entry?.resolve(message.result);
      }
    } else {
      for (const fn of listeners.get(message.method) ?? []) {
        fn(message.params);
      }
    }
  });
  return {
    send(method, params = {}) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject, method });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    on(method, fn) {
      let list = listeners.get(method);
      if (list == null) {
        listeners.set(method, (list = []));
      }
      list.push(fn);
    },
    disconnect() {
      ws.close();
    },
  };
}
