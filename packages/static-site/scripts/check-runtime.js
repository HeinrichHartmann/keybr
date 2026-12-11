// Runtime location check, design decision D13.2.
//
// Serves the build from a nested sub-path on a local static server, loads it
// in headless Chrome, exercises the app, and fails on failed requests,
// requests outside the sub-path, application server endpoints, websockets, or
// wrongly typed model files.
//
// Usage:
//   node scripts/check-runtime.js [--s3-default] [--expect-content-type-failure]
//
// --s3-default serves `*.data` as `binary/octet-stream` like S3 does by
// default, instead of the documented `application/octet-stream`.
// --expect-content-type-failure inverts the result: the check passes only if
// it fails with a content type problem (the negative test).
//
// Environment: CHROME_PATH selects the Chrome executable.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { launchChrome } from "./chrome.js";
import { startServer } from "./static-server.js";

const basePath = "/a/b/typing/";
const buildDir = join(dirname(fileURLToPath(import.meta.url)), "..", "build");
const stepTimeout = 20_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Classifies a request URL against the allowed origin and sub-path.
 * Returns a problem description, or null if the request is fine.
 */
export function classifyRequest(url, origin) {
  if (/^(data|blob|about):/.test(url)) {
    return null;
  }
  const { origin: reqOrigin, pathname } = new URL(url);
  if (pathname.startsWith("/_/") || pathname.includes("/_/")) {
    return `application server endpoint requested: ${url}`;
  }
  if (reqOrigin !== origin) {
    return `request to another origin: ${url}`;
  }
  if (!pathname.startsWith(basePath)) {
    return `request outside ${basePath}: ${url}`;
  }
  return null;
}

async function run({ mapData }) {
  const problems = [];
  const exercised = [];
  const requests = new Map();
  const server = await startServer({ dir: buildDir, basePath, mapData });
  const origin = `http://127.0.0.1:${server.port}`;
  const baseUrl = `${origin}${basePath}`;
  let chrome = null;
  try {
    chrome = await launchChrome();
    const { send, on } = chrome;

    on("Network.requestWillBeSent", ({ requestId, request }) => {
      requests.set(requestId, { url: request.url });
      const problem = classifyRequest(request.url, origin);
      if (problem != null) {
        problems.push(problem);
      }
    });
    on("Network.responseReceived", ({ requestId, response }) => {
      const url = response.url;
      if (response.status >= 400) {
        problems.push(`failed request (HTTP ${response.status}): ${url}`);
      }
      if (url.split(/[?#]/)[0].endsWith(".data")) {
        const type = String(
          response.headers["content-type"] ??
            response.headers["Content-Type"] ??
            "",
        ).toLowerCase();
        if (type !== "application/octet-stream") {
          problems.push(
            `content type problem: model file served as "${type}" instead of "application/octet-stream": ${url}`,
          );
        }
      }
      requests.set(requestId, { url });
    });
    on("Network.loadingFailed", ({ requestId, errorText, canceled }) => {
      if (!canceled) {
        const url = requests.get(requestId)?.url ?? requestId;
        problems.push(`failed request (${errorText}): ${url}`);
      }
    });
    on("Network.webSocketCreated", ({ url }) => {
      problems.push(`websocket connection opened: ${url}`);
    });
    on("Runtime.exceptionThrown", ({ exceptionDetails }) => {
      problems.push(
        `uncaught exception: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`,
      );
    });

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Network.enable");

    const evaluate = async (expression) => {
      const result = await send("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (result.exceptionDetails != null) {
        throw new Error(
          `evaluate failed: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`,
        );
      }
      return result.result.value;
    };

    const waitFor = async (what, expression) => {
      const deadline = Date.now() + stepTimeout;
      let lastError = null;
      while (Date.now() < deadline) {
        try {
          if (await evaluate(expression)) {
            return;
          }
          lastError = null;
        } catch (err) {
          // While a navigation or reload is in progress the document may be
          // incomplete (e.g. no body yet), so evaluation errors are retried.
          lastError = err;
        }
        await sleep(100);
      }
      throw new Error(
        `timeout waiting for ${what}` +
          (lastError != null ? ` (last error: ${lastError.message})` : ""),
      );
    };

    // The lesson line contains private-use characters used as markers.
    const lessonExpr = `(document.body.innerText.split("\\n").find((l) => /^[a-z \\uE000-\\uF8FF]{30,}$/.test(l)) ?? "").replace(/[^a-z ]/g, "")`;
    const lessonLine = () => evaluate(lessonExpr);

    // The lesson line with any letters, including German umlauts.
    const anyLessonExpr = `(document.body.innerText.split("\\n").find((l) => /^[a-zäöüß \\uE000-\\uF8FF]{30,}$/.test(l)) ?? "").replace(/[^a-zäöüß ]/g, "")`;
    // The first letters of the top letter row of the on-screen keyboard:
    // QWERTY for the US layout, QWERTZ for the German layout (which also has
    // AltGr labels between the letters).
    const keyRowExpr = `(() => { const t = [...document.querySelectorAll("svg text")].map((x) => x.textContent); const i = t.indexOf("Tab"); return i < 0 ? "" : t.slice(i + 1).filter((x) => /^[A-Z]$/.test(x)).slice(0, 6).join(""); })()`;

    const typeText = async (text) => {
      for (const ch of text) {
        const code = ch === " " ? "Space" : `Key${ch.toUpperCase()}`;
        const vk = ch === " " ? 32 : ch.toUpperCase().charCodeAt(0);
        await send("Input.dispatchKeyEvent", {
          type: "keyDown",
          key: ch,
          text: ch,
          unmodifiedText: ch,
          code,
          windowsVirtualKeyCode: vk,
        });
        await send("Input.dispatchKeyEvent", {
          type: "keyUp",
          key: ch,
          code,
          windowsVirtualKeyCode: vk,
        });
        await sleep(25);
      }
    };

    const clickNav = (hash) =>
      evaluate(
        `(() => { const a = document.querySelector('nav a[href="${hash}"]'); if (a == null) return false; a.click(); return true; })()`,
      );

    const step = async (name, fn) => {
      // With the S3 default content type the negative test outcome is already
      // decided by the first content type problem; skip slow, doomed steps.
      if (
        !mapData &&
        problems.some((p) => p.startsWith("content type problem"))
      ) {
        return false;
      }
      try {
        await fn();
        exercised.push(name);
        return true;
      } catch (err) {
        problems.push(`step "${name}" failed: ${err.message}`);
        return false;
      }
    };

    const stepsOk = [];

    stepsOk.push(
      await step("practice: load and type a lesson", async () => {
        await send("Page.navigate", { url: baseUrl });
        await waitFor("practice lesson text", `${lessonExpr}.length >= 30`);
        await send("Emulation.setDeviceMetricsOverride", {
          width: 1440,
          height: 1000,
          deviceScaleFactor: 1,
          mobile: false,
        });
        try {
          await waitFor(
            "passage centered vertically on screen",
            `(() => { const rect=document.querySelector("main textarea").closest("[id]").firstElementChild.getBoundingClientRect();return Math.abs(rect.top+rect.height/2-innerHeight/2)<2; })()`,
          );
          const toggle = (name) =>
            evaluate(
              `document.querySelector('[role="toolbar"] button[aria-label="${name}"]').click()`,
            );
          const lineSignature = `(() => {
            const line = document.querySelector("main textarea").closest("[id]").querySelector("[dir]");
            return [getComputedStyle(line).font, line.clientWidth, line.clientHeight].join("|");
          })()`;
          await waitFor(
            "metrics off by default",
            `document.querySelector('button[aria-label="Statistics"]').getAttribute("aria-pressed") === "false"`,
          );
          const bareLine = await evaluate(lineSignature);
          await toggle("Keyboard");
          await toggle("Statistics");
          await waitFor(
            "keyboard docks without resizing or rewrapping the passage",
            `(() => {
              const lesson = document.querySelector("main textarea").closest("[id]");
              const keyboard = lesson.nextElementSibling?.querySelector(":scope > svg");
              if (!keyboard) return false;
              const text = lesson.firstElementChild.getBoundingClientRect();
              const keys = keyboard.getBoundingClientRect();
              const stage = lesson.parentElement.getBoundingClientRect();
              const gap = keys.top - text.bottom;
              return ${lineSignature} === ${JSON.stringify(bareLine)} &&
                keys.height > 0 && gap >= 1 && Math.abs(keys.bottom - stage.bottom) < 2 &&
                text.top + text.height / 2 < innerHeight / 2 - 10 &&
                document.scrollingElement.scrollHeight <= innerHeight + 1;
            })()`,
          );
          await toggle("Keyboard");
        } finally {
          await send("Emulation.clearDeviceMetricsOverride");
        }
        const line = await lessonLine();
        const handsFree = `document.querySelector('button[aria-label="Hands-free mode"]')`;
        const chromeOpacity = `Array.from([document.querySelector("nav"), document.querySelector('[role="toolbar"]')], el => getComputedStyle(el).opacity).join(",")`;
        const handsFreeWasOn = await evaluate(
          `${handsFree}.getAttribute("aria-pressed") === "true"`,
        );
        if (!handsFreeWasOn) await evaluate(`${handsFree}.click()`);
        await evaluate(`document.activeElement.blur()`);
        await typeText(line[0]);
        await waitFor(
          "hands-free hides navigation and toolbar on typing",
          `${chromeOpacity} === "0,0"`,
        );
        await send("Input.dispatchMouseEvent", {
          type: "mouseMoved",
          x: 40,
          y: 40,
        });
        await waitFor(
          "mouse movement restores controls",
          `${chromeOpacity} === "1,1"`,
        );
        if (!handsFreeWasOn) await evaluate(`${handsFree}.click()`);
        await typeText(line.slice(1));
        await waitFor(
          "lesson completion (new lesson text)",
          `${lessonExpr} !== ${JSON.stringify(line)}`,
        );
        await sleep(500); // Let the result be stored.
      }),
    );

    const titles = {};
    stepsOk.push(
      await step(
        "books: resume the next lesson after switching books",
        async () => {
          await clickNav("#/books/pick");
          const pick = async (author) => {
            const button = `[...document.querySelectorAll("main button")].find(b => b.textContent.includes(${JSON.stringify(author)}))`;
            await waitFor(author, `!!${button}`);
            await evaluate(`${button}.click()`);
            await waitFor(
              "book trainer",
              `document.querySelector("textarea") != null`,
            );
          };
          await pick("Lewis Carroll");
          const passage = `(document.body.innerText.split("\\n").find(line => /[\\uE000\\uE001]/.test(line) && line.length > 25) ?? "").replace(/[\\uE000\\uE001]/g," ").trim()`;
          await evaluate(`document.querySelector("textarea").focus()`);
          await waitFor("book passage", `${passage}.length > 25`);
          const first = await evaluate(passage);
          await typeText(first);
          await waitFor(
            "next passage",
            `${passage}.length > 25 && ${passage} !== ${JSON.stringify(first)}`,
          );
          const next = await evaluate(passage);
          const change = () =>
            evaluate(
              `document.querySelector('main a[href="#/books/pick"]').click()`,
            );
          await change();
          await pick("Jack London");
          await change();
          await pick("Lewis Carroll");
          await waitFor(
            "resumed book passage",
            `${passage} === ${JSON.stringify(next)}`,
          );
          await send("Page.reload");
          await waitFor(
            "persisted book passage",
            `${passage} === ${JSON.stringify(next)}`,
          );
        },
      ),
    );
    stepsOk.push(
      await step(
        "Dhammapada: type a verse, resume, and jump chapters",
        async () => {
          await evaluate(`location.hash = "#/books/pick/all?q=Dhammapada"`);
          const pick = `[...document.querySelectorAll("main button")].find(b => b.textContent.includes("The Dhammapada"))`;
          await waitFor("Dhammapada picker result", `!!${pick}`);
          await evaluate(`${pick}.click()`);
          const caption = (text) =>
            `document.querySelector("main h1")?.textContent === ${JSON.stringify(`The Dhammapada / ${text} / 423`)}`;
          const firstChapter = "The Twin-Verses · Chapter 1 / 26 - Verse ";
          await waitFor("verse 1", caption(firstChapter + "1"));
          try {
            for (const width of [1920, 390]) {
              await send("Emulation.setDeviceMetricsOverride", {
                width,
                height: 900,
                deviceScaleFactor: 1,
                mobile: false,
              });
              await waitFor(
                `Auto verse centered with at most 25% overhang per side at ${width}px`,
                `(() => {
                  const verse = document.querySelector("[data-poem-page] [dir]");
                  const header = document.querySelector("main h1").closest("header").getBoundingClientRect();
                  const surface = verse.closest("[data-practice-passage]").getBoundingClientRect();
                  const rect = verse.getBoundingClientRect();
                  return surface.left >= header.left - header.width / 4 - 1 &&
                    surface.right <= header.right + header.width / 4 + 1 &&
                    ${width === 1920 ? "surface.width > header.width + 1" : "surface.left >= 0 && surface.right <= innerWidth"} &&
                    rect.width > 0 && rect.left >= surface.left && rect.right <= surface.right &&
                    Math.abs(rect.left + rect.right - header.left - header.right) < 3 &&
                    verse.scrollWidth <= verse.clientWidth + 1 &&
                    parseFloat(getComputedStyle(verse).fontSize) <= 3 * parseFloat(getComputedStyle(document.documentElement).fontSize);
                })()`,
              );
            }
          } finally {
            await send("Emulation.clearDeviceMetricsOverride");
          }
          const chapterSelect = `document.querySelector('select[aria-label="Jump to chapter…"]')`;
          await waitFor(
            "chapter navigation beside the title",
            `${chapterSelect}?.closest("header") && !${chapterSelect}.closest('[role="toolbar"]')`,
          );
          await waitFor(
            "four source lines in the opening verse",
            `document.querySelectorAll("[data-poem-page] [dir] br").length === 3`,
          );
          const passageText = `document.querySelector("[data-practice-passage] [dir]").innerText.replace(/[\\u00A0\\uE000\\uE001]/g, " ").replace(/ +\\n/g, "\\n")`;
          const first = await evaluate(passageText);
          if (
            !first.startsWith("All that we are") ||
            !first.endsWith("the carriage.")
          ) {
            throw new Error("expected the complete first verse");
          }
          for (const name of [
            "Skip punctuation",
            "Accept lowercase for capital letters",
          ]) {
            const toggle = `document.querySelector('[role="toolbar"] button[aria-label="${name}"]')`;
            await evaluate(`${toggle}.click()`);
            await waitFor(
              name,
              `${toggle}.getAttribute("aria-pressed") === "true"`,
            );
          }
          await waitFor(
            "matching options preserve the original verse",
            `${passageText} === ${JSON.stringify(first)}`,
          );
          await evaluate(`document.querySelector("textarea").focus()`);
          // Keep the colon and final period, omit commas and type capitals in lowercase.
          for (const text of first.toLowerCase().replaceAll(",", "")) {
            if (text === "\n") {
              const enter = {
                key: "Enter",
                code: "Enter",
                windowsVirtualKeyCode: 13,
              };
              await send("Input.dispatchKeyEvent", {
                ...enter,
                type: "keyDown",
                text: "\r",
              });
              await send("Input.dispatchKeyEvent", { ...enter, type: "keyUp" });
            } else {
              await send("Input.insertText", { text });
            }
          }
          await waitFor("verse 2", caption(firstChapter + "2"));
          await waitFor(
            "reading navigation hidden while typing",
            `getComputedStyle(${chapterSelect}).visibility === "hidden" && getComputedStyle(document.querySelector('nav[aria-label="Library location"]')).visibility === "hidden" && getComputedStyle(document.querySelector("main h1")).visibility === "visible"`,
          );
          await send("Page.reload");
          await waitFor("resume verse 2", caption(firstChapter + "2"));
          await evaluate(
            `document.querySelector('button[aria-label="Previous passage"]').click()`,
          );
          await waitFor("previous verse", caption(firstChapter + "1"));
          await waitFor(
            "back disabled at first verse",
            `document.querySelector('button[aria-label="Previous passage"]').disabled`,
          );
          await evaluate(
            `document.querySelector('button[title^="Skip the current lesson"]').click()`,
          );
          await waitFor(
            "forward to verse 2 again",
            caption(firstChapter + "2"),
          );
          await evaluate(`{
          const select = document.querySelector('select[aria-label="Jump to chapter…"]');
          select.value = "on-earnestness";
          select.dispatchEvent(new Event("change", { bubbles: true }));
        }`);
          await waitFor(
            "chapter 2",
            caption("On Earnestness · Chapter 2 / 26 - Verse 21"),
          );
        },
      ),
    );
    stepsOk.push(
      await step(
        "pasted text: type a paragraph with a hard break",
        async () => {
          await clickNav("#/custom");
          const editor = `document.querySelector('textarea[aria-label="Paste your text here"]')`;
          await waitFor("paste editor", `!!${editor}`);
          await evaluate(`(() => {
          const clipboardData = new DataTransfer();
          clipboardData.setData("text/plain", "one\\ntwo \\nthree\\n\\nfour");
          ${editor}.dispatchEvent(new ClipboardEvent("paste", {clipboardData, bubbles: true, cancelable: true}));
        })()`);
          await evaluate(
            `[...document.querySelectorAll("main button")].find(b => b.textContent === "Start typing").click()`,
          );
          const text = `document.querySelector("[data-poem-page] [dir]")`;
          await waitFor(
            "only the first paragraph, with its hard break",
            `${text}?.querySelectorAll("br").length === 1 && ${text}.textContent.endsWith("three")`,
          );
          await evaluate(`document.querySelector("main textarea").focus()`);
          await typeText("one two three");
          await waitFor("second paragraph", `${text}?.textContent === "four"`);
          await evaluate(
            `document.querySelector('button[aria-label="Previous passage"]').click()`,
          );
          await waitFor(
            "back to first paragraph",
            `${text}?.querySelectorAll("br").length === 1`,
          );
        },
      ),
    );
    for (const [name, hash] of [
      ["help", "#/help"],
      ["typing test", "#/typing-test"],
      ["profile", "#/profile"],
      ["layouts", "#/layouts"],
      ["preferences", "#/preferences"],
    ]) {
      stepsOk.push(
        await step(`navigate: ${name}`, async () => {
          await waitFor(
            `navigation link ${hash}`,
            `document.querySelector('nav a[href="${hash}"]') != null`,
          );
          const before = await evaluate("document.title");
          if (!(await clickNav(hash))) {
            throw new Error(`navigation link ${hash} not found`);
          }
          await waitFor(
            `${name} page`,
            `location.hash === "${hash}" && document.title !== ${JSON.stringify(before)}`,
          );
          titles[hash] = await evaluate("document.title");
          const path = await evaluate("location.pathname + location.search");
          if (path !== basePath) {
            throw new Error(`URL path changed to ${path}`);
          }
        }),
      );
    }

    stepsOk.push(
      await step("reload: #/typing-test", async () => {
        await send("Page.navigate", { url: `${baseUrl}#/typing-test` });
        await waitFor("deep link hash", `location.hash === "#/typing-test"`);
        await send("Page.reload");
        await waitFor(
          "typing test page after reload",
          `location.hash === "#/typing-test" && document.title === ${JSON.stringify(titles["#/typing-test"])}`,
        );
      }),
    );

    const selectLanguage = (id) =>
      evaluate(`(() => {
        const select = document.querySelector("nav select");
        if (select == null) return false;
        const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
        set.call(select, ${JSON.stringify(id)});
        select.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      })()`);

    let englishLesson = "";
    stepsOk.push(
      await step("language: practice starts with the US layout", async () => {
        if (!(await clickNav("#/guided"))) {
          throw new Error("practice link not found");
        }
        await waitFor("practice page", `${anyLessonExpr}.length >= 30`);
        await waitFor(
          "Guided Auto uses M and the semibold system font",
          `(() => {
            const line = getComputedStyle(document.querySelector("[data-practice-passage] [dir]"));
            return parseFloat(line.fontSize) === 3 * parseFloat(getComputedStyle(document.documentElement).fontSize)
              && line.fontFamily.startsWith("system-ui") && line.fontWeight === "600";
          })()`,
        );
        await evaluate(`(() => {
          const keyboard = document.querySelector('[role="toolbar"] button[aria-label="Keyboard"]');
          if (keyboard.getAttribute("aria-pressed") === "false") keyboard.click();
        })()`);
        await waitFor("US layout", `${keyRowExpr} === "QWERTY"`);
        englishLesson = await evaluate(anyLessonExpr);
      }),
    );

    stepsOk.push(
      await step("language: switch to German", async () => {
        if (!(await selectLanguage("de"))) {
          throw new Error("language selector not found");
        }
        await waitFor("German layout", `${keyRowExpr} === "QWERTZ"`);
        await waitFor(
          "German lesson text",
          `${anyLessonExpr}.length >= 30 && ${anyLessonExpr} !== ${JSON.stringify(englishLesson)}`,
        );
        await waitFor(
          "German UI",
          `document.documentElement.lang === "de" && document.body.innerText.includes("Quellcode")`,
        );
        const path = await evaluate("location.pathname + location.search");
        if (path !== basePath) {
          throw new Error(`URL path changed to ${path}`);
        }
      }),
    );

    stepsOk.push(
      await step("language: German is remembered after reload", async () => {
        await send("Page.reload");
        await waitFor(
          "German UI after reload",
          `document.documentElement.lang === "de" && document.body.innerText.includes("Quellcode")`,
        );
        await waitFor(
          "German layout after reload",
          `${keyRowExpr} === "QWERTZ"`,
        );
      }),
    );

    stepsOk.push(
      await step(
        "Stille Nacht: third stanza retains its sung lines",
        async () => {
          await evaluate(`location.hash = "#/books/pick/all?q=Stille%20Nacht"`);
          try {
            const song = `[...document.querySelectorAll("main button")].find(b => b.textContent.includes("Stille Nacht"))`;
            await waitFor("Stille Nacht in the library", `!!${song}`);
            await evaluate(`${song}.click()`);
            const text = `document.querySelector("[data-poem-page] [dir]")`;
            const next = `document.querySelector('button[title^="Überspringen Sie die aktuelle Lektion"]')`;
            await waitFor(
              "first stanza",
              `${text}?.textContent.includes("Alles")`,
            );
            await evaluate(`${next}.click()`);
            await waitFor(
              "second stanza",
              `${text}?.textContent.includes("Gottes") && document.querySelector("main h1").textContent.endsWith("Kapitel 1 / 1 - Strophe 2 / 3")`,
            );
            await evaluate(`${next}.click()`);
            await waitFor(
              "third stanza has separate refrain lines",
              `(() => {
              const verse = ${text};
              if (!verse?.textContent.includes("Hirten")) return false;
              const lines = verse.innerText.replace(/[\\uE000\\uE001\\u00A0]/g, " ").split("\\n").map(line => line.trim());
              return verse.querySelectorAll("br").length === 5 && lines.at(-2) === "Christ, der Retter, ist da," && lines.at(-1) === "Christ, der Retter, ist da!";
            })()`,
            );
            await evaluate(`document.querySelector("main textarea").focus()`);
            await typeText("S");
            await waitFor(
              "stanza number stays visible while typing",
              `(() => {
              const heading = document.querySelector("main h1");
              return document.activeElement.matches("textarea") && heading.innerText.endsWith("Kapitel 1 / 1 - Strophe 3 / 3") && getComputedStyle(heading).visibility === "visible";
            })()`,
            );
          } finally {
            await clickNav("#/guided");
          }
        },
      ),
    );

    stepsOk.push(
      await step("language: switch back to English", async () => {
        if (!(await selectLanguage("en"))) {
          throw new Error("language selector not found");
        }
        await waitFor(
          "English UI",
          `document.documentElement.lang === "en" && document.body.innerText.includes("Source code")`,
        );
        await waitFor("US layout again", `${keyRowExpr} === "QWERTY"`);
      }),
    );

    stepsOk.push(
      await step("reload after switching back", async () => {
        await send("Page.reload");
        await waitFor(
          "English UI after reload",
          `document.documentElement.lang === "en" && document.body.innerText.includes("Source code")`,
        );
        await waitFor("US layout after reload", `${keyRowExpr} === "QWERTY"`);
        await sleep(300);
      }),
    );

    // Google Fonts are loaded only after the user agreed. Any request to
    // another origin is reported by the request hook above, so this step fails
    // if opening the menu loads a remote font without consent.
    stepsOk.push(
      await step(
        "fonts: the menu asks for consent and loads nothing",
        async () => {
          const opened = await evaluate(
            `(() => { const b = document.querySelector('[role="toolbar"] button[aria-label="Font"]'); if (b == null) return false; b.click(); return true; })()`,
          );
          if (!opened) {
            throw new Error("font menu button not found");
          }
          await waitFor(
            "consent notice",
            `document.body.innerText.includes("Load more fonts") && document.body.innerText.includes("Ubuntu Mono")`,
          );
          const remote = await evaluate(
            `document.body.innerText.includes("Caveat") || document.querySelector('link[href*="fonts.googleapis.com"]') != null`,
          );
          if (remote) {
            throw new Error("remote fonts are offered before the consent");
          }
          await evaluate(
            `document.querySelector('[role="toolbar"] button[aria-label="Font"]').click()`,
          );
          await sleep(300);
        },
      ),
    );
    stepsOk.push(
      await step(
        "appearance: apply Code Light, customize and restore without replacing the passage",
        async () => {
          const appearance = `document.querySelector('button[aria-label="Appearance"]')`;
          const picked = (name) =>
            `document.querySelector('[data-appearance] button[aria-label="${name}"]')`;
          const action = (label) =>
            `[...document.querySelectorAll("[data-appearance] button")].find(b => b.textContent.trim() === "${label}")`;
          const before = await evaluate(anyLessonExpr);
          const themes = `document.querySelector('[role="toolbar"] select[aria-label="Theme"]')`;
          await waitFor(
            "Appearance is last",
            `Array.from(${themes}.closest('[role="toolbar"]').querySelectorAll('button,select')).at(-1) === ${appearance}`,
          );
          await waitFor(
            "previous, reset, forward precede Theme and Appearance",
            `(() => { const controls = [...${themes}.closest('[role="toolbar"]').querySelectorAll('button,select')].slice(-5); return controls[0]?.getAttribute("aria-label") === "Previous passage" && controls[1]?.title.startsWith("Reset the current lesson") && controls[2]?.title.startsWith("Skip the current lesson") && controls[3] === ${themes} && controls[4] === ${appearance}; })()`,
          );
          const selectPreset = (id) =>
            evaluate(
              `(() => { const select = ${themes}; select.value = ${JSON.stringify(id)}; select.dispatchEvent(new Event("change", { bubbles: true })); })()`,
            );
          for (const scheme of ["light", "dark"]) {
            await selectPreset(`code-${scheme}`);
            await waitFor(
              `Code ${scheme} applies its palette and typing font`,
              `getComputedStyle(document.documentElement).colorScheme === "${scheme}" &&
                getComputedStyle(document.querySelector("[data-practice-passage] [dir]")).fontFamily.includes("Share Tech") &&
                getComputedStyle(document.querySelector("[data-practice-passage] [dir] > span > span")).fontWeight === "400"`,
            );
          }
          for (const [id, scheme] of [
            ["terminal-8bit", "dark"],
            ["terminal-8bit-light", "light"],
          ]) {
            await selectPreset(id);
            await waitFor(
              `${id} loads its pixel font without Google Fonts`,
              `getComputedStyle(document.documentElement).colorScheme === "${scheme}" &&
              getComputedStyle(document.querySelector("[data-practice-passage] [dir]")).fontFamily.includes("VT323") &&
              [...document.fonts].some(face => face.family.includes("VT323") && face.status === "loaded") &&
              !document.querySelector('link[href*="fonts.googleapis.com"]')`,
            );
          }
          await selectPreset("typewriter");
          await waitFor(
            "Special Elite waits for consent",
            `!!document.querySelector("dialog[open]") && !document.querySelector('link[href*="fonts.googleapis.com"]')`,
          );
          await evaluate(`document.querySelector("dialog button").click()`);
          await selectPreset("handwriting");
          await waitFor(
            "handwriting preset",
            `document.querySelector('button[aria-label="Font"]').textContent.includes("Gloria Hallelujah")`,
          );
          for (const [id, scheme] of [
            ["typewriter-dark", "dark"],
            ["typewriter", "light"],
          ]) {
            await selectPreset(id);
            await waitFor(
              `${id} uses its paper palette and remembers the local font`,
              `getComputedStyle(document.documentElement).colorScheme === "${scheme}" &&
                getComputedStyle(document.body).backgroundImage.startsWith("url(") &&
                !document.querySelector("dialog[open]") && document.querySelector('button[aria-label="Font"]').textContent.includes("Courier Prime")`,
            );
          }
          const weight = `getComputedStyle(document.querySelector('[data-practice-passage] [dir] > span > span')).fontWeight`;
          await waitFor(
            "Typewriter starts at regular weight",
            `${weight} === "400"`,
          );
          await selectPreset("music");
          await waitFor(
            "Music toolbar preset keeps the passage",
            `document.documentElement.dataset.color === "music" && document.querySelector('button[aria-label="Font"]').textContent.includes("Nunito") && ${anyLessonExpr} === ${JSON.stringify(before)}`,
          );
          const sounds = `document.querySelector('button[aria-label="Keyboard sounds"]')`;
          await waitFor(
            "Music enables keyboard sounds",
            `${sounds}.getAttribute("aria-pressed") === "true"`,
          );
          await selectPreset("handwriting");
          await waitFor(
            "Handwriting mutes key and error sounds",
            `${sounds}.getAttribute("aria-pressed") === "false"`,
          );
          await selectPreset("music");
          await waitFor(
            "Music restores its score background",
            `document.documentElement.dataset.color === "music" && getComputedStyle(document.body).backgroundImage.startsWith("url(")`,
          );
          await evaluate(`${appearance}.click()`);
          await waitFor(
            "gallery follows toolbar",
            `${picked("Music")}?.getAttribute("aria-pressed") === "true"`,
          );
          await waitFor("theme gallery", `!!${picked("Code Light")}`);
          await waitFor(
            "Appearance replaces the sidebar and main content",
            `!!document.querySelector('nav[aria-label="Appearance"]') && !document.querySelector('nav a[href="#/guided"], dialog') && !document.querySelector("main textarea").getClientRects().length`,
          );
          await evaluate(`${picked("Code Light")}.click()`);
          await waitFor(
            "Code Light preset",
            `document.documentElement.dataset.color === "code-light" && document.querySelector('[role="toolbar"] button[aria-label="Font"]').textContent.includes("Share Tech")`,
          );
          await evaluate(`document.querySelector("figure textarea").focus()`);
          await typeText("The");
          await waitFor(
            "preview uses the trainer input",
            `Array.from(document.querySelectorAll("figure span")).some(el => el.textContent === "The" && el.style.color.includes("--textinput--hit__color"))`,
          );
          await evaluate(`${action("Done")}.click()`);
          await waitFor(
            "same passage",
            `!document.querySelector("[data-appearance]") && ${anyLessonExpr} === ${JSON.stringify(before)}`,
          );
          await evaluate(
            `document.querySelector('[role="toolbar"] button[aria-label="Font"]').click()`,
          );
          const mono = `[...document.querySelectorAll("button")].find(b => b.textContent === "Roboto Mono")`;
          await waitFor("built-in font", `!!${mono}`);
          await evaluate(`${mono}.click()`);
          await evaluate(`${appearance}.click()`);
          await waitFor(
            "toolbar edit created Custom from Code Light",
            `document.querySelector("[data-appearance]").innerText.includes("Based on Code Light") && document.querySelector("figcaption").innerText.includes("Roboto Mono")`,
          );
          await evaluate(`${picked("Code Light")}.click()`);
          await waitFor(
            "restored preset",
            `${picked("Code Light")}.getAttribute("aria-pressed") === "true" && document.querySelector("figcaption").innerText.includes("Share Tech")`,
          );
          const section = (name) =>
            `[...document.querySelectorAll("nav button")].find(b => b.textContent.trim() === "${name}")`;
          await evaluate(`${section("Custom")}.click()`);
          await waitFor(
            "keyboard section",
            `document.querySelector("[data-appearance]").innerText.includes("Colored keys") && document.querySelector("figcaption").innerText.includes("Roboto Mono")`,
          );
          await waitFor("custom editor", `!!${action("Export")}`);
          await send("Page.reload");
          await waitFor(
            "saved Custom restored after reload",
            `!!${action("Export")} && document.querySelector("figcaption").innerText.includes("Roboto Mono") && document.documentElement.dataset.color === "code-light"`,
          );
          await waitFor(
            "expanded color sections",
            `document.querySelectorAll("[data-appearance] legend button[aria-expanded=true]").length >= 10`,
          );
          await send("Emulation.setDeviceMetricsOverride", {
            width: 390,
            height: 844,
            deviceScaleFactor: 1,
            mobile: false,
          });
          try {
            await waitFor(
              "custom editor fits a narrow screen",
              `document.documentElement.scrollWidth <= innerWidth && ${action("Close")}.getBoundingClientRect().right <= innerWidth`,
            );
          } finally {
            await send("Emulation.clearDeviceMetricsOverride");
          }
          await evaluate("history.back()");
          await waitFor(
            "Back returns to practice after reload",
            `!document.querySelector("[data-appearance]") && ${anyLessonExpr}.length >= 30`,
          );
        },
      ),
    );
  } catch (err) {
    problems.push(`environment or driver problem: ${err.message}`);
  } finally {
    await chrome?.close();
    await server.close();
  }
  return {
    problems: [...new Set(problems)],
    exercised,
    requestCount: requests.size,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const mapData = !args.includes("--s3-default");
  const expectContentTypeFailure = args.includes(
    "--expect-content-type-failure",
  );
  console.log(
    `check-runtime: serving ${buildDir} at ${basePath} (*.data as ${mapData ? "application/octet-stream" : "binary/octet-stream, S3 default"})`,
  );
  const { problems, exercised, requestCount } = await run({ mapData });
  console.log(`check-runtime: ${requestCount} requests observed`);
  for (const name of exercised) {
    console.log(`  exercised: ${name}`);
  }
  if (expectContentTypeFailure) {
    const found = problems.filter((p) => p.startsWith("content type problem"));
    if (found.length > 0) {
      console.log(
        `check-runtime: OK, failed as expected with ${found.length} content type problem(s), for example:`,
      );
      console.log(`  ${found[0]}`);
      return 0;
    }
    console.error(
      "check-runtime: FAILED, expected a content type problem but none was reported",
    );
    for (const problem of problems) {
      console.error(`  ${problem}`);
    }
    return 1;
  }
  if (problems.length > 0) {
    console.error(`check-runtime: FAILED (${problems.length} problem(s))`);
    for (const problem of problems) {
      console.error(`  ${problem}`);
    }
    return 1;
  }
  console.log("check-runtime: OK");
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().then(
    (code) => {
      process.exit(code);
    },
    (err) => {
      console.error(err);
      process.exit(1);
    },
  );
}
