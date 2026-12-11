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
import { passageText } from "@keybr/textinput";
import { LessonKeys } from "./key.ts";
import { Lesson } from "./lesson.ts";
import { lessonProps } from "./settings.ts";
import { Target } from "./target.ts";

export class BooksLesson extends Lesson {
  readonly book: Book;
  readonly content: Content;
  readonly paragraphs: readonly string[];
  readonly paragraphIndex: number;
  readonly wordList: readonly string[];
  readonly #passages: {
    text: string;
    end: number;
    reference: { chapter: string; verse: string; total?: string } | null;
    stanza: { number: number; total: number } | null;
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
      Math.max(0, this.paragraphs.length - 1),
    );
    const ordered = this.paragraphs.slice(this.paragraphIndex);
    const { chapters, verseRefs } = book.entry;
    // Psalm numbers reset even when a numbered superscription was omitted.
    const chapterNumbering =
      verseRefs &&
      chapters.every(
        ({ paragraphIndex }) =>
          paragraphIndex === 0 ||
          Number(verseRefs[paragraphIndex].split("-")[0]) <=
            Number(verseRefs[paragraphIndex - 1].split("-").at(-1)),
      );
    const showStanza =
      book.isPoetry ||
      book.preserveLines ||
      book.entry.collection.split("/")[0] === "songs";
    let offset = 0;
    this.wordList = ordered.flatMap((text, i) => {
      const words = splitParagraph(text);
      offset += words.length;
      if (text) {
        const index = this.paragraphIndex + i;
        const verse = verseRefs?.[index];
        const chapterIndex =
          verse || showStanza
            ? chapters.findLastIndex(
                ({ paragraphIndex }) => paragraphIndex <= index,
              )
            : -1;
        const chapter = chapters[chapterIndex];
        const chapterEnd =
          chapters[chapterIndex + 1]?.paragraphIndex ?? this.paragraphs.length;
        this.#passages.push({
          text,
          end: offset,
          reference:
            chapter && verse
              ? {
                  chapter: chapter.title,
                  verse,
                  ...(chapterNumbering && {
                    total: verseRefs[chapterEnd - 1].split("-").at(-1),
                  }),
                }
              : null,
          stanza:
            chapter && showStanza && !verse
              ? {
                  number: index - chapter.paragraphIndex + 1,
                  total: chapterEnd - chapter.paragraphIndex,
                }
              : null,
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
    const { text, reference, stanza } = this.#passages[this.#passageIndex];
    return {
      text,
      reference,
      stanza,
      isLast: this.#passageIndex === this.#passages.length - 1,
    };
  }

  get hasPreviousPassage() {
    return this.#passageIndex != null && this.#passageIndex > 0;
  }

  previousPassage() {
    if (this.#passageIndex == null || this.#passageIndex === 0)
      throw new RangeError("No previous passage");
    return this.#openPassage(this.#passageIndex - 1);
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
      return this.#openPassage(this.#passageIndex);
    }

    throw new RangeError("Book contains no typeable passages");
  }

  #openPassage(index: number) {
    this.#passageIndex = index;
    const passage = this.#passages[index];
    this.#wordIndex = passage.end;
    return passageText(passage.text);
  }

  #flattenContent(content: Content) {
    const codePoints = new Set(this.keyboard.getCodePoints());
    return flattenContent(content).map((paragraph) =>
      filterText(paragraph, codePoints),
    );
  }
}
