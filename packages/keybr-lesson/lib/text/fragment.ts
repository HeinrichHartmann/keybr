import { type Settings } from "@keybr/settings";
import { wordsPerLessonProp } from "../words-per-lesson.ts";
import { type WordGenerator } from "./words.ts";

export function generateFragment(
  settings: Settings,
  nextWord: WordGenerator,
  { repeatWords = 1 }: { readonly repeatWords?: number } = {},
): string {
  // Fork change: the lesson length is a number of words, see
  // words-per-lesson.ts.
  const count = settings.get(wordsPerLessonProp);
  const words: string[] = [];
  while (true) {
    const word = nextWord() || "?";
    for (let i = 1; i <= repeatWords; i++) {
      words.push(word);
      if (words.length >= count) {
        return words.join(" ");
      }
    }
  }
}
