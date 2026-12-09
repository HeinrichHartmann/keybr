// Fork addition (not in upstream): the lesson length as a number of words,
// replacing upstream's "add words to lessons" character count
// (`lessonProps.length`). See docs/fork.md.
import { numberProp } from "@keybr/settings";

export const wordsPerLessonProp = numberProp("lesson.wordsPerLesson", 20, {
  min: 1,
  max: 100,
});
