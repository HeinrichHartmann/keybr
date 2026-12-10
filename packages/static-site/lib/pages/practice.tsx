import {
  BookmarksContext,
  type PracticeFrame,
  PracticeFrameContext,
  PracticePage,
} from "@keybr/page-practice";
import { ResultLoader } from "@keybr/result-loader";
import { bookmarks } from "../bookmarks.ts";
import { FontPicker } from "../FontMenu.tsx";

export default function Page(frame: PracticeFrame) {
  return (
    <ResultLoader>
      <BookmarksContext.Provider value={bookmarks}>
        <PracticeFrameContext.Provider
          value={{ ...frame, fontPicker: <FontPicker /> }}
        >
          <PracticePage />
        </PracticeFrameContext.Provider>
      </BookmarksContext.Provider>
    </ResultLoader>
  );
}
