import { lessonProps, LessonType, wordsPerLessonProp } from "@keybr/lesson";
import { useSettings } from "@keybr/settings";
import { useContext, useState } from "react";
import { useIntl } from "react-intl";
import * as styles from "./Controls.module.less";
import { PracticeFrameContext } from "./frame.ts";

export function WordCountDial() {
  const { settings, updateSettings } = useSettings();
  const { wordCount } = useContext(PracticeFrameContext);
  const { locale } = useIntl();
  const [drag, setDrag] = useState<number | null>(null);
  const type = settings.get(lessonProps.type);
  if (type === LessonType.CODE || type === LessonType.NUMBERS) return null;
  const value = wordCount?.value ?? settings.get(wordsPerLessonProp);
  const german = locale.startsWith("de");
  const label = german ? "Wörter pro Lektion" : "Words per lesson";
  const commit = (count: number) => {
    if (count === value) return;
    if (wordCount) wordCount.onChange(count);
    else updateSettings(settings.set(wordsPerLessonProp, count));
  };
  return (
    <label className={styles.wordCount} title={label}>
      {german ? "Wörter" : "Words"}
      <input
        type="range"
        aria-label={label}
        min={wordsPerLessonProp.min}
        max={wordsPerLessonProp.max}
        step={1}
        value={drag ?? value}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDrag(value);
        }}
        onChange={(e) => {
          const count = e.currentTarget.valueAsNumber;
          if (drag == null) commit(count);
          else setDrag(count);
        }}
        onPointerUp={(e) => {
          if (drag != null) commit(e.currentTarget.valueAsNumber);
          setDrag(null);
        }}
        onPointerCancel={() => setDrag(null)}
      />
      <span>{drag ?? value}</span>
    </label>
  );
}
