import { LessonCompletedContext, PracticePage } from "@keybr/page-practice";
import { ResultLoader } from "@keybr/result-loader";

export type CustomPracticeProps = {
  /** Called whenever a lesson is finished, even a too short one to be recorded. */
  readonly onPracticed: () => void;
};

export default function Page({ onPracticed }: CustomPracticeProps) {
  return (
    <ResultLoader>
      <LessonCompletedContext.Provider value={onPracticed}>
        <PracticePage />
      </LessonCompletedContext.Provider>
    </ResultLoader>
  );
}
