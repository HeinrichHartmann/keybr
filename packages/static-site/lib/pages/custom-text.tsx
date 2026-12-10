import {
  LessonCompletedContext,
  LessonSkippedContext,
  PracticePage,
} from "@keybr/page-practice";
import { ResultLoader } from "@keybr/result-loader";

export type CustomPracticeProps = {
  /** Called whenever a lesson is finished, even a too short one to be recorded, or skipped. */
  readonly onPracticed: () => void;
};

export default function Page({ onPracticed }: CustomPracticeProps) {
  return (
    <ResultLoader>
      <LessonCompletedContext.Provider value={onPracticed}>
        <LessonSkippedContext.Provider value={onPracticed}>
          <PracticePage />
        </LessonSkippedContext.Provider>
      </LessonCompletedContext.Provider>
    </ResultLoader>
  );
}
