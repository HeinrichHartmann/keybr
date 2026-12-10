import {
  LessonCompletedContext,
  LessonSkippedContext,
  type PracticeFrame,
  PracticeFrameContext,
  PracticePage,
} from "@keybr/page-practice";
import { ResultLoader } from "@keybr/result-loader";
import { FontPicker } from "../FontMenu.tsx";

export type CustomPracticeProps = PracticeFrame & {
  /** Called whenever a lesson is finished, even a too short one to be recorded, or skipped. */
  readonly onPracticed: () => void;
};

export default function Page({ onPracticed, ...frame }: CustomPracticeProps) {
  return (
    <ResultLoader>
      <LessonCompletedContext.Provider value={onPracticed}>
        <LessonSkippedContext.Provider value={onPracticed}>
          <PracticeFrameContext.Provider
            value={{ ...frame, fontPicker: <FontPicker /> }}
          >
            <PracticePage />
          </PracticeFrameContext.Provider>
        </LessonSkippedContext.Provider>
      </LessonCompletedContext.Provider>
    </ResultLoader>
  );
}
