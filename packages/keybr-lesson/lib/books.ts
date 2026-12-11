import {
  type Book,
  type BookContent,
  type Content,
  flattenContent,
  splitParagraph,
} from "@keybr/content";
import { filterText, type Keyboard } from "@keybr/keyboard";
import { clamp } from "@keybr/lang";
import { type PhoneticModel } from "@keybr/phonetic-model";
import { type KeyStatsMap } from "@keybr/result";
import { type Settings } from "@keybr/settings";
import { verseBreak } from "@keybr/textinput";
import { LessonKeys } from "./key.ts";
import { Lesson } from "./lesson.ts";
import { lessonProps } from "./settings.ts";
import { Target } from "./target.ts";
import { generateFragment } from "./text/fragment.ts";
import { wordSequence } from "./text/words.ts";

export class BooksLesson extends Lesson {
  readonly book: Book;
  readonly content: Content;
  readonly paragraphs: readonly string[];
  readonly paragraphIndex: number;
  readonly wordList: readonly string[];
  readonly #passages: {
    text: string;
    end: number;
    reference: { chapter: string; verse: string } | null;
  }[] = [];
  #passageIndex: number | null = null;
  #wordIndex = 0;

  constructor(
    settings: Settings,
    keyboard: Keyboard,
    model: PhoneticModel,
    { book, content }: BookContent,
  ) {
    super(settings, keyboard, model);
    const paragraphIndex = this.settings.get(lessonProps.books.paragraphIndex);
    this.book = book;
    this.content = content;
    this.paragraphs = this.#flattenContent(content);
    this.paragraphIndex = clamp(
      paragraphIndex,
      0,
      Math.max(0, this.paragraphs.length - (book.onePassageAtATime ? 1 : 0)),
    );
    const ordered = [
      ...this.paragraphs.slice(this.paragraphIndex),
      ...(book.onePassageAtATime
        ? []
        : this.paragraphs.slice(0, this.paragraphIndex)),
    ];
    let offset = 0;
    this.wordList = ordered.flatMap((text, i) => {
      const words = splitParagraph(text);
      offset += words.length;
      if (book.onePassageAtATime && text) {
        const index = this.paragraphIndex + i;
        const verse = book.entry.verseRefs?.[index];
        const chapter =
          verse &&
          book.entry.chapters.findLast(
            ({ paragraphIndex }) => paragraphIndex <= index,
          );
        this.#passages.push({
          text,
          end: offset,
          reference:
            chapter && verse ? { chapter: chapter.title, verse } : null,
        });
      }
      return words;
    });
  }

  override get letters() {
    return this.model.letters;
  }

  get wordIndex() {
    return this.#wordIndex;
  }

  set wordIndex(index: number) {
    this.#wordIndex = index;
    this.#passageIndex = null;
  }

  get currentPassage() {
    if (this.#passageIndex == null) return null;
    const { text, reference } = this.#passages[this.#passageIndex];
    return {
      text,
      reference,
      isLast: this.#passageIndex === this.#passages.length - 1,
    };
  }

  override update(keyStatsMap: KeyStatsMap) {
    return LessonKeys.includeAll(keyStatsMap, new Target(this.settings));
  }

  override generate() {
    if (this.#passages.length) {
      const last = this.#passages.length - 1;
      if (this.#passageIndex == null) {
        // A legacy word bookmark may point into a verse. Start at its beginning.
        const index = this.#passages.findIndex(
          ({ end }) => end > this.wordIndex,
        );
        this.#passageIndex = index < 0 ? last : index;
      } else {
        this.#passageIndex = Math.min(this.#passageIndex + 1, last);
      }
      const passage = this.#passages[this.#passageIndex];
      this.#wordIndex = passage.end;
      return passage.text
        .split("\n")
        .flatMap((line, i) => (i ? [verseBreak, line] : [line]));
    }
    return generateFragment(this.settings, wordSequence(this.wordList, this));
  }

  #flattenContent(content: Content) {
    const lettersOnly = this.settings.get(lessonProps.books.lettersOnly);
    const lowercase = this.settings.get(lessonProps.books.lowercase);
    const codePoints = new Set(this.keyboard.getCodePoints());
    if (lettersOnly) {
      for (const codePoint of codePoints) {
        if (!this.model.language.includes(codePoint)) {
          codePoints.delete(codePoint);
        }
      }
    }
    return flattenContent(content).map((paragraph) => {
      let text = filterText(paragraph, codePoints);
      if (lowercase) {
        text = this.model.language.lowerCase(text);
      }
      return text;
    });
  }
}
