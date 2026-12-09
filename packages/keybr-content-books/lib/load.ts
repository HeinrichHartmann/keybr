import { type Book, type Content } from "@keybr/content";
import { bookLoaders } from "./loaders.generated.ts";

// The loaders are generated from the texts, see packages/static-site/texts.
export async function loadContent(book: Book): Promise<Content> {
  const loader = Object.hasOwn(bookLoaders, book.id)
    ? bookLoaders[book.id]
    : null;
  if (loader == null) {
    throw new Error(`No content for the book "${book.id}"`);
  }
  return loader();
}
