import { type NumbersLesson } from "@keybr/lesson";
import { Description, FieldSet, SettingHint } from "@keybr/widget";
import { type ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";
import { BenfordProp } from "./BenfordProp.tsx";

export function NumbersLessonSettings({
  lesson,
}: {
  readonly lesson: NumbersLesson;
}): ReactNode {
  const { formatMessage } = useIntl();
  return (
    <>
      <SettingHint>
        <Description>
          <FormattedMessage
            id="lessonType.numbers.description"
            defaultMessage="Practice numbers only."
          />
        </Description>
      </SettingHint>
      <FieldSet
        legend={formatMessage({
          id: "t_Lesson_options",
          defaultMessage: "Lesson options",
        })}
      >
        <BenfordProp />
      </FieldSet>
    </>
  );
}
