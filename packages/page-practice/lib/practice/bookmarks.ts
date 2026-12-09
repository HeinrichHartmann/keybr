import { type BooksLesson } from "@keybr/lesson";
import { createContext } from "react";

export const BookmarksContext = createContext<{
  restore(lesson: BooksLesson): number;
  save(lesson: BooksLesson): void;
} | null>(null);
