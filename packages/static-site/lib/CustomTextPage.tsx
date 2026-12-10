import {
  KeyboardOptions,
  KeyboardProvider,
  useKeyboard,
} from "@keybr/keyboard";
import { lessonProps, LessonType, wordsPerLessonProp } from "@keybr/lesson";
import { ScreenFrame } from "@keybr/pages-shared";
import { SettingsContext, useSettings } from "@keybr/settings";
import {
  type ClipboardEvent,
  type ComponentType,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router";
import { cleanText, passagesOf, titleOf } from "./custom-text.ts";
import {
  addToHistory,
  readHistory,
  removeFromHistory,
} from "./custom-text-history.ts";
import * as styles from "./CustomTextPage.module.less";
import { type CustomPracticeProps } from "./pages/custom-text.tsx";
import { getShellStrings } from "./strings.ts";

const custom = lessonProps.customText;

function safeLocalStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function CustomTextPage({
  practice,
}: {
  readonly practice: ComponentType<CustomPracticeProps>;
}) {
  return (
    <KeyboardProvider>
      <Content practice={practice} />
    </KeyboardProvider>
  );
}

function Content({
  practice: Practice,
}: {
  readonly practice: ComponentType<CustomPracticeProps>;
}) {
  const strings = getShellStrings(useIntl().locale);
  const navigate = useNavigate();
  const { settings, updateSettings } = useSettings();
  const keyboard = useKeyboard();
  const [source, setSource] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [history, setHistory] = useState(() => readHistory(safeLocalStorage()));
  const input = useRef<HTMLTextAreaElement>(null);
  const trainer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, [source]);
  // Focus the asynchronously loaded passage once, not while a toolbar is open.
  useEffect(() => {
    if (source == null) {
      return;
    }
    let attempts = 0;
    const timer = setInterval(() => {
      const target = trainer.current?.querySelector("textarea");
      if (target != null) {
        if (document.activeElement !== target) target.focus();
        clearInterval(timer);
      }
      if (++attempts >= 30) {
        clearInterval(timer);
      }
    }, 100);
    return () => {
      clearInterval(timer);
    };
  }, [source, index]);

  const lettersOnly = settings.get(custom.lettersOnly);
  const lowercase = settings.get(custom.lowercase);
  const size = settings.get(wordsPerLessonProp);
  const { language } = KeyboardOptions.from(settings);
  const options = useMemo(
    () => ({
      codePoints: keyboard.getCodePoints(),
      language,
      lettersOnly,
      lowercase,
    }),
    [keyboard, language, lettersOnly, lowercase],
  );
  const passages = useMemo(
    () => (source != null ? passagesOf(source, options, size) : []),
    [source, options, size],
  );

  const onPracticed = useCallback(() => {
    setIndex((index) => index + 1);
  }, []);

  const open = (text: string) => {
    setSource(text);
    setIndex(0);
  };

  // A paste is cleaned and shown for editing, practice starts on submit.
  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    event.preventDefault();
    const pasted = cleanText(
      event.clipboardData.getData("text/plain"),
      options,
    );
    if (pasted === "") {
      setNotice(strings.nothingTypeable);
      return;
    }
    const { selectionStart, selectionEnd } = event.currentTarget;
    setNotice(null);
    setDraft(
      draft.substring(0, selectionStart) +
        pasted +
        draft.substring(selectionEnd),
    );
  };

  const start = (text: string) => {
    if (passagesOf(text, options, size).length === 0) {
      setNotice(strings.nothingTypeable);
      return;
    }
    const { saved } = addToHistory(safeLocalStorage(), text);
    setHistory(readHistory(safeLocalStorage()));
    setNotice(saved ? null : strings.notSaved);
    open(text);
  };

  const cleanupOptions = (
    <>
      <label>
        <input
          type="checkbox"
          checked={lowercase}
          onChange={(event) => {
            updateSettings(
              settings.set(custom.lowercase, event.target.checked),
            );
          }}
        />
        {strings.lowercaseOption}
      </label>
      <label>
        <input
          type="checkbox"
          checked={lettersOnly}
          onChange={(event) => {
            updateSettings(
              settings.set(custom.lettersOnly, event.target.checked),
            );
          }}
        />
        {strings.lettersOnlyOption}
      </label>
    </>
  );

  const passage = passages[Math.min(index, passages.length)];
  if (source != null) {
    const back = () => {
      setSource(null);
    };
    const chapters = passages.at(-1)?.chapter ?? 0;
    const titleActions = (
      <>
        <button type="button" onClick={back}>
          {strings.pasteAnother}
        </button>
        {cleanupOptions}
      </>
    );
    const status = (passage != null || notice != null) && (
      <div className={styles.status}>
        {passage != null && (
          <span role="status">
            {strings.passage} {Math.min(index, passages.length - 1) + 1}/
            {passages.length}
            {chapters > 0 ? ` · ${passage.chapter + 1}/${chapters + 1}` : ""}
          </span>
        )}
        {notice != null && <span role="alert">{notice}</span>}
      </div>
    );
    if (passage == null || index >= passages.length) {
      return (
        <ScreenFrame
          title={titleOf(source)}
          context={strings.customText}
          titleActions={titleActions}
          bottomBar={status}
        >
          <p role="status">{strings.textDone}</p>
          <div>
            <button
              type="button"
              onClick={() => {
                setIndex(0);
              }}
            >
              {strings.practiceAgain}
            </button>
          </div>
        </ScreenFrame>
      );
    }
    // The trainer sees one passage at a time as a custom lesson. The overridden
    // properties are never persisted.
    const scoped = settings
      .set(lessonProps.type, LessonType.CUSTOM)
      .set(custom.content, passage.words.join(" "))
      .set(custom.randomize, false)
      .set(custom.lettersOnly, false)
      .set(custom.lowercase, false)
      .set(wordsPerLessonProp, passage.words.length);
    return (
      <SettingsContext.Provider
        value={{
          settings: scoped,
          updateSettings: (next) => {
            let persisted = next;
            const keep = <T,>(prop: Parameters<typeof settings.get<T>>[0]) => {
              if (next.get(prop) === scoped.get(prop)) {
                persisted = persisted.set(prop, settings.get(prop));
              }
            };
            keep(lessonProps.type);
            keep(custom.content);
            keep(custom.randomize);
            keep(custom.lettersOnly);
            keep(custom.lowercase);
            keep(wordsPerLessonProp);
            updateSettings(persisted);
            if (next.get(lessonProps.type) !== LessonType.CUSTOM) {
              navigate("/");
            }
          },
        }}
      >
        <div ref={trainer}>
          <Practice
            onPracticed={onPracticed}
            wordCount={{
              value: size,
              onChange: (count) => {
                // Keep the first word of the current passage in view after rechunking.
                setIndex(Math.floor((index * size) / count));
                updateSettings(settings.set(wordsPerLessonProp, count));
              },
            }}
            title={titleOf(source)}
            context={strings.customText}
            titleActions={titleActions}
            status={status}
          />
        </div>
      </SettingsContext.Provider>
    );
  }

  return (
    <ScreenFrame
      title={strings.customText}
      titleActions={
        <>
          <button
            type="button"
            disabled={draft.trim() === ""}
            onClick={() => {
              start(draft);
            }}
          >
            {strings.startTyping}
          </button>
          {cleanupOptions}
        </>
      }
      bottomBar={notice != null && <span role="alert">{notice}</span>}
    >
      <textarea
        ref={input}
        className={styles.paste}
        aria-label={strings.pasteText}
        placeholder={strings.pasteText}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
        }}
        onPaste={onPaste}
      />
      <section className={styles.history}>
        <h2>{strings.pastTexts}</h2>
        {history.length === 0 ? (
          <p>{strings.noPastTexts}</p>
        ) : (
          <ul className={styles.entries}>
            {history.map((entry) => (
              <li key={entry.id}>
                <span>{entry.title}</span>
                <button
                  type="button"
                  onClick={() => {
                    setNotice(null);
                    open(entry.text);
                  }}
                >
                  {strings.practiceText}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHistory(removeFromHistory(safeLocalStorage(), entry.id));
                  }}
                >
                  {strings.removeText}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </ScreenFrame>
  );
}
