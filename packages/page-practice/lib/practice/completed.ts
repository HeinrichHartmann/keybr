// Fork addition (not in upstream), see docs/fork.md.
import { type Result } from "@keybr/result";
import { createContext } from "react";

/**
 * Called whenever the learner finishes a lesson, whether or not the result is
 * long and slow enough to be recorded.
 */
export const LessonCompletedContext = createContext<
  ((result: Result) => void) | null
>(null);

/** Called when the learner skips a lesson with the forward button or hotkey. */
export const LessonSkippedContext = createContext<(() => void) | null>(null);
