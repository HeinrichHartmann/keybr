import { isStrayTypingKey } from "@keybr/commands";
import { ScreenFrame } from "@keybr/pages-shared";
import { type LineList, makeStats } from "@keybr/textinput";
import { useSoundPlayer } from "@keybr/textinput-sounds";
import { TextArea } from "@keybr/textinput-ui";
import { Box, type Focusable, useView, useWindowEvent } from "@keybr/widget";
import { type RefObject, useRef, useState } from "react";
import {
  type TextGenerator,
  TextGeneratorLoader,
} from "../generators/index.ts";
import { Session, type TestResult } from "../session/index.ts";
import { type CompositeSettings, useCompositeSettings } from "../settings.ts";
import { views } from "../views.tsx";
import { LineTemplate } from "./LineTemplate.tsx";
import { TestProgress } from "./TestProgress.tsx";
import * as styles from "./TestScreen.module.less";
import { typingTestTitle } from "./title.tsx";
import { Toolbar } from "./Toolbar.tsx";

export function TestScreen() {
  const focusRef = useRef<Focusable>(null);
  const { duration, textSource, textInput } = useCompositeSettings();
  return (
    <TextGeneratorLoader>
      {(generator) => (
        <Controller
          key={JSON.stringify([duration, textSource, textInput])}
          generator={generator}
          focusRef={focusRef}
        />
      )}
    </TextGeneratorLoader>
  );
}

function Controller({
  generator,
  focusRef,
}: {
  generator: TextGenerator;
  focusRef: RefObject<Focusable | null>;
}) {
  const { setView } = useView(views);
  const settings = useCompositeSettings();
  const player = useSoundPlayer();
  const [session] = useState(() => nextTest(settings, generator));
  const [lines, setLines] = useState<LineList>(() => session.getLines());
  const [progress, setProgress] = useState(Session.emptyProgress);
  useWindowEvent(
    "keydown",
    (event) => {
      // Move focus before the browser delivers this key's native input event.
      if (isStrayTypingKey(event)) focusRef.current?.focus();
    },
    true,
  );
  return (
    <ScreenFrame
      title={typingTestTitle}
      toolbar={
        <Toolbar
          onConfigure={() => {
            setView("settings");
          }}
          onChange={() => {
            requestAnimationFrame(() => focusRef.current?.focus());
          }}
        />
      }
    >
      <Box alignItems="center" justifyContent="center">
        <div className={styles.text}>
          <TextArea
            focusRef={focusRef}
            settings={settings.textDisplay}
            lines={lines}
            wrap={false}
            onKeyDown={session.handleKeyDown}
            onKeyUp={session.handleKeyUp}
            onInput={(event) => {
              const { feedback, progress, completed } =
                session.handleInput(event);
              setLines(session.getLines());
              setProgress(progress);
              player(feedback, event.codePoint);
              if (completed) {
                setView("report", { result: makeResult(session) });
              }
            }}
            lineTemplate={LineTemplate}
          />
          <TestProgress progress={progress} />
        </div>
      </Box>
    </ScreenFrame>
  );
}

function nextTest(settings: CompositeSettings, generator: TextGenerator) {
  return new Session({ ...settings, numLines: 5, numCols: 55 }, generator);
}

function makeResult(session: Session): TestResult {
  const steps = session.getSteps();
  const events = session.getEvents();
  return {
    stats: makeStats(steps),
    steps,
    events,
  };
}
