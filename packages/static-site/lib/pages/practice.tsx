import { BookmarksContext, PracticePage } from "@keybr/page-practice";
import { ResultLoader } from "@keybr/result-loader";
import { bookmarks } from "../bookmarks.ts";

export default function Page() {
  return (
    <ResultLoader>
      <BookmarksContext.Provider value={bookmarks}>
        <PracticePage />
      </BookmarksContext.Provider>
    </ResultLoader>
  );
}
