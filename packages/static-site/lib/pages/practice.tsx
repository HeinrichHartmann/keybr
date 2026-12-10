import {
  BookmarksContext,
  type PracticeFrame,
  PracticeFrameContext,
  PracticePage,
} from "@keybr/page-practice";
import { ResultLoader } from "@keybr/result-loader";
import { bookmarks } from "../bookmarks.ts";

export default function Page(frame: PracticeFrame) {
  return (
    <ResultLoader>
      <BookmarksContext.Provider value={bookmarks}>
        <PracticeFrameContext.Provider value={frame}>
          <PracticePage />
        </PracticeFrameContext.Provider>
      </BookmarksContext.Provider>
    </ResultLoader>
  );
}
