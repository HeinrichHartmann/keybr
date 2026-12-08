import {
  Attr,
  type Char,
  type TextDisplaySettings,
  WhitespaceStyle,
} from "@keybr/textinput";
import { type CodePoint } from "@keybr/unicode";
import { type ReactNode } from "react";
import * as styles from "./chars.module.less";
import { getTextStyle } from "./styles.ts";

export function renderChars(
  settings: TextDisplaySettings,
  chars: readonly Char[],
): ReactNode[] {
  const nodes: ReactNode[] = [];
  type Span = { chars: CodePoint[]; attrs: number; cls: string | null };
  let span: Span = { chars: [], attrs: 0, cls: null };
  const pushSpan = (nextSpan: Span) => {
    if (span.chars.length > 0) {
      nodes.push(
        <span
          key={nodes.length}
          className={getClassName(span)}
          style={getTextStyle(span, /* special= */ false)}
        >
          {settings.uppercase
            ? toUpperCase(settings, span.chars)
            : String.fromCodePoint(...span.chars)}
        </span>,
      );
    }
    span = nextSpan;
  };
  for (let i = 0; i < chars.length; i++) {
    const { codePoint, attrs, cls = null } = chars[i];
    if (codePoint > 0x0020) {
      if (span.attrs !== attrs || span.cls !== cls) {
        pushSpan({ chars: [], attrs, cls });
      }
      span.chars.push(codePoint);
    } else {
      pushSpan({ chars: [], attrs, cls });
      nodes.push(
        <span
          key={nodes.length}
          className={getClassName(span)}
          style={getTextStyle(span, /* special= */ true)}
        >
          {specialChar(settings.whitespaceStyle, codePoint)}
        </span>,
      );
    }
  }
  pushSpan({ chars: [], attrs: 0, cls: null });
  return nodes;
}

function toUpperCase(
  { language }: TextDisplaySettings,
  chars: readonly CodePoint[],
): string {
  let s = "";
  for (const codePoint of chars) {
    // Keep one character per code point, e.g. "ß" becomes "ẞ", not "SS".
    const upper =
      codePoint === /* "ß" */ 0x00df
        ? "ẞ"
        : language.upperCase(String.fromCodePoint(codePoint));
    s += [...upper].length === 1 ? upper : String.fromCodePoint(codePoint);
  }
  return s;
}

function specialChar(whitespaceStyle: WhitespaceStyle, codePoint: CodePoint) {
  switch (codePoint) {
    case 0x0009:
      return "\uE002";
    case 0x000a:
      return "\uE003";
    case 0x0020:
      switch (whitespaceStyle) {
        case WhitespaceStyle.Bar:
          return "\uE001";
        case WhitespaceStyle.Bullet:
          return "\uE000";
        default:
          return "\u00A0";
      }
    default:
      return `U+${codePoint.toString(16).padStart(4, "0")}`;
  }
}

function getClassName({ attrs }: { readonly attrs: Attr }) {
  return attrs === Attr.Cursor ? styles.cursor : undefined;
}

const cursorSelector = `.${styles.cursor}`;

export function findCursor(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>(cursorSelector) ?? null;
}
