import { test } from "node:test";
import { Book } from "@keybr/content";
import { Language } from "@keybr/keyboard";
import { lessonProps } from "@keybr/lesson";
import { Settings } from "@keybr/settings";
import { equal, isTrue } from "rich-assert";
import { applySetup, findSetup } from "./language-setups.ts";
import { translatedIndex, translationOf } from "./translation.ts";

const book = (id: string) => Book.ALL.find((item) => item.id === id)!;

/** The passage of a book that contains chapter `c`, verse `v`. */
function passage(b: Book, c: number, v: number) {
  const { chapters, verseRefs } = b.entry;
  const start = chapters[c - 1].paragraphIndex;
  const end = chapters[c]?.paragraphIndex ?? verseRefs!.length;
  for (let i = start; i < end; i++) {
    const [first, last = first] = verseRefs![i].split("-").map(Number);
    if (first <= v && v <= last) return i;
  }
  throw new Error(`${b.id} ${c}:${v}`);
}

const contains = (b: Book, index: number, c: number, v: number) => {
  const { chapters, verseRefs } = b.entry;
  const chapter = chapters.findLastIndex((x) => x.paragraphIndex <= index) + 1;
  const [first, last = first] = verseRefs![index].split("-").map(Number);
  return chapter === c && first <= v && v <= last;
};

test("translations are linked by work", () => {
  equal(translationOf(book("en-john"), Language.LA)?.id, "la-vulgate-iohannes");
  equal(translationOf(book("la-vulgate-lucas"), Language.DE)?.id, "de-luke");
  equal(
    translationOf(book("en-alice-wonderland"), Language.DE)?.id,
    "de-alice-wonderland",
  );
  equal(translationOf(book("en-john"), Language.EN), null);
  equal(translationOf(book("la-caesar-de-bello-gallico"), Language.EN), null);
});

test("the first verse of the passage is kept across the gospels", () => {
  const from = book("en-john");
  for (const [c, v] of [
    [1, 1],
    [3, 16],
    [11, 35],
    [21, 25],
  ]) {
    const index = passage(from, c, v);
    const [first] = from.entry.verseRefs![index].split("-").map(Number);
    for (const id of ["de-john", "la-vulgate-iohannes"]) {
      const to = book(id);
      const target = translatedIndex(from.entry, to.entry, index);
      isTrue(contains(to, target, c, first), `${id} ${c}:${first}`);
    }
  }
});

test("books without verses keep the chapter and relative position", () => {
  const from = book("en-alice-wonderland").entry;
  const to = book("de-alice-wonderland").entry;
  const index = translatedIndex(from, to, from.chapters[4].paragraphIndex + 3);
  isTrue(index >= to.chapters[4].paragraphIndex);
  isTrue(index < to.chapters[5].paragraphIndex);
});

test("switching the language opens the translation at the same verse", () => {
  const from = book("en-luke");
  const settings = new Settings()
    .set(lessonProps.books.book, from)
    .set(lessonProps.books.paragraphIndex, passage(from, 15, 11));
  const [first] = from.entry
    .verseRefs![passage(from, 15, 11)].split("-")
    .map(Number);
  const result = applySetup(settings, findSetup("la")!);
  const to = result.get(lessonProps.books.book);
  equal(to.id, "la-vulgate-lucas");
  isTrue(contains(to, result.get(lessonProps.books.paragraphIndex), 15, first));
});
