import { type KeyId, useKeyboard } from "@keybr/keyboard";
import { BooksLesson } from "@keybr/lesson";
import { type Result } from "@keybr/result";
import { useSettings } from "@keybr/settings";
import { type LineList, toTextDisplaySettings } from "@keybr/textinput";
import { addKey, deleteKey, emulateLayout } from "@keybr/textinput-events";
import { useSoundPlayer } from "@keybr/textinput-sounds";
import { useDocumentEvent, useHotkeys, useWindowEvent } from "@keybr/widget";
import {
  memo,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { LessonSkippedContext } from "./completed.ts";
import { Presenter } from "./Presenter.tsx";
import {
  type LastLesson,
  LessonState,
  makeLastLesson,
  type Progress,
} from "./state/index.ts";

export const Controller = memo(function Controller({
  progress,
  onResult,
}: {
  readonly progress: Progress;
  readonly onResult: (result: Result) => void;
}): ReactNode {
  const { settings } = useSettings();
  const display = useMemo(() => toTextDisplaySettings(settings), [settings]);
  const {
    state,
    handleResetLesson,
    handleSkipLesson,
    handleLeaveInput,
    handleKeyDown,
    handleKeyUp,
    handleInput,
  } = useLessonState(progress, onResult);
  const onSkipped = useContext(LessonSkippedContext);
  const skipLesson = () => {
    handleSkipLesson();
    onSkipped?.();
  };
  useHotkeys({
    ["Ctrl+ArrowLeft"]: handleResetLesson,
    ["Ctrl+ArrowRight"]: skipLesson,
    ["Escape"]: handleResetLesson,
  });
  useWindowEvent("focus", handleResetLesson);
  useWindowEvent("blur", handleResetLesson);
  useDocumentEvent("visibilitychange", handleResetLesson);
  return (
    <Presenter
      display={display}
      state={state}
      lines={state.lines}
      depressedKeys={state.depressedKeys}
      onResetLesson={handleResetLesson}
      onSkipLesson={skipLesson}
      onLeaveInput={handleLeaveInput}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onInput={handleInput}
    />
  );
});

function useLessonState(
  progress: Progress,
  onResult: (result: Result) => void,
) {
  const keyboard = useKeyboard();
  const playSounds = useSoundPlayer();
  const player = useRef(playSounds);
  player.current = playSounds;
  const [key, setKey] = useState(0); // Creates new LessonState instances.
  const [, setLines] = useState<LineList>({ text: "", lines: [] }); // Forces UI update.
  const [, setDepressedKeys] = useState<readonly KeyId[]>([]); // Forces UI update.
  const lastLessonRef = useRef<LastLesson | null>(null);

  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  return useMemo(() => {
    // New lesson.
    let poemFinished = false;
    const state = new LessonState(progress, (result, textInput) => {
      const { lesson } = progress;
      poemFinished =
        lesson instanceof BooksLesson && lesson.currentPassage?.isLast === true;
      if (!poemFinished) setKey(key + 1);
      lastLessonRef.current = makeLastLesson(result, textInput.steps);
      onResultRef.current(result);
    });
    state.lastLesson = lastLessonRef.current;
    setLines(state.lines);
    setDepressedKeys(state.depressedKeys);
    const handleLeaveInput = () => {
      setDepressedKeys((state.depressedKeys = []));
    };
    const handleResetLesson = () => {
      if (poemFinished) return;
      state.resetLesson();
      setLines(state.lines);
      handleLeaveInput();
    };
    const handleSkipLesson = () => {
      if (poemFinished) return;
      state.skipLesson();
      setLines(state.lines);
      handleLeaveInput();
    };
    const { onKeyDown, onKeyUp, onInput } = emulateLayout(
      state.settings,
      keyboard,
      {
        onKeyDown: (event) => {
          setDepressedKeys(
            (state.depressedKeys = addKey(state.depressedKeys, event.code)),
          );
        },
        onKeyUp: (event) => {
          setDepressedKeys(
            (state.depressedKeys = deleteKey(state.depressedKeys, event.code)),
          );
        },
        onInput: (event) => {
          if (poemFinished) return;
          state.lastLesson = null;
          const feedback = state.onInput(event);
          setLines(state.lines);
          player.current(feedback, event.codePoint);
        },
      },
    );
    return {
      state,
      handleResetLesson,
      handleSkipLesson,
      handleLeaveInput,
      handleKeyDown: onKeyDown,
      handleKeyUp: onKeyUp,
      handleInput: onInput,
    };
  }, [progress, keyboard, key]);
}
