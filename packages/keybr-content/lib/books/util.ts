import type { Content } from "./types.ts";

/** Unmarked source wraps flow; a trailing space marks a hard line break. */
export function joinParagraph(lines: readonly string[], preserveLines = false) {
  return lines
    .map(
      (line, i) =>
        line.trim() +
        (i === lines.length - 1
          ? ""
          : preserveLines || line.endsWith(" ")
            ? "\n"
            : " "),
    )
    .join("");
}

export function flattenContent(content: Content): readonly string[] {
  const result: string[] = [];
  for (const [title, paragraphs] of content) {
    result.push(...paragraphs);
  }
  return result;
}

export function splitParagraph(paragraph: string): readonly string[] {
  return paragraph.split(/\s+/g);
}
