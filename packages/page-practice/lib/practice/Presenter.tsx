import { type KeyId } from "@keybr/keyboard";
import { names } from "@keybr/lesson-ui";
import { ScreenFrame } from "@keybr/pages-shared";
import { Preferences } from "@keybr/settings";
import { type LineList, type TextDisplaySettings } from "@keybr/textinput";
import {
  type IInputEvent,
  type IKeyboardEvent,
  ModifierState,
} from "@keybr/textinput-events";
import { TextArea } from "@keybr/textinput-ui";
import { type Focusable } from "@keybr/widget";
import { createRef, PureComponent, type ReactNode, useContext } from "react";
import { FormattedMessage } from "react-intl";
import { Controls } from "./Controls.tsx";
import { PracticeFrameContext } from "./frame.ts";
import { Indicators } from "./Indicators.tsx";
import * as visibilityStyles from "./keyboard-visibility.module.less";
import { HideKeyboardButton, propView, View } from "./keyboard-visibility.tsx";
import { DeferredKeyboardPresenter } from "./KeyboardPresenter.tsx";
import { PracticeTour } from "./PracticeTour.tsx";
import { type LessonState } from "./state/index.ts";
import * as studio from "./Studio.module.less";
import { FontSize, fontSizeProp } from "./toolbar-settings.ts";

type Props = {
  readonly display: TextDisplaySettings;
  readonly state: LessonState;
  readonly lines: LineList;
  readonly depressedKeys: readonly KeyId[];
  readonly onResetLesson: () => void;
  readonly onSkipLesson: () => void;
  readonly onLeaveInput: () => void;
  readonly onKeyDown: (ev: IKeyboardEvent) => void;
  readonly onKeyUp: (ev: IKeyboardEvent) => void;
  readonly onInput: (ev: IInputEvent) => void;
};

type State = {
  readonly fontSize: FontSize;
  readonly view: View;
  readonly tour: boolean;
  readonly focus: boolean;
};

export class Presenter extends PureComponent<Props, State> {
  readonly focusRef = createRef<Focusable>();

  override state: State = {
    fontSize: Preferences.get(fontSizeProp),
    view: Preferences.get(propView),
    tour: false,
    focus: false,
  };

  override render() {
    const {
      props: { state, lines, depressedKeys },
      state: { view, tour, focus },
      handleResetLesson,
      handleSkipLesson,
      handleKeyDown,
      handleKeyUp,
      handleInput,
      handleFocus,
      handleBlur,
      handleChangeView,
      handleHideKeyboard,
      handleHelp,
      handleTourClose,
    } = this;
    // One layout for every view: a view only adds or removes the keyboard
    // and the indicators, so the text input is never remounted.
    return (
      <PracticeLayout
        state={state}
        view={view}
        focus={tour || focus}
        depressedKeys={depressedKeys}
        toggledKeys={ModifierState.modifiers}
        onHideKeyboard={handleHideKeyboard}
        controls={
          <Controls
            view={view}
            fontSize={this.state.fontSize}
            onSize={(fontSize) => {
              Preferences.set(fontSizeProp, fontSize);
              this.setState({ fontSize });
            }}
            onChangeView={handleChangeView}
            onResetLesson={handleResetLesson}
            onSkipLesson={handleSkipLesson}
            onHelp={handleHelp}
          />
        }
        textInput={
          <TextArea
            focusRef={this.focusRef}
            settings={this.props.display}
            lines={lines}
            size={
              this.state.fontSize === FontSize.Auto
                ? textSize(view)
                : sizes[this.state.fontSize]
            }
            demo={tour}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onKeyUp={handleKeyUp}
            onInput={handleInput}
          />
        }
        tour={tour && <PracticeTour onClose={handleTourClose} />}
      />
    );
  }

  handleResetLesson = () => {
    this.props.onResetLesson();
    this.focusRef.current?.focus();
  };

  handleSkipLesson = () => {
    this.props.onSkipLesson();
    this.focusRef.current?.focus();
  };

  handleKeyDown = (ev: IKeyboardEvent) => {
    if (this.state.focus) {
      this.props.onKeyDown(ev);
    }
  };

  handleKeyUp = (ev: IKeyboardEvent) => {
    if (this.state.focus) {
      this.props.onKeyUp(ev);
    }
  };

  handleInput = (ev: IInputEvent) => {
    if (this.state.focus) {
      this.props.onInput(ev);
    }
  };

  handleFocus = () => {
    this.setState({ focus: true });
  };

  handleBlur = () => {
    this.setState({ focus: false });
    this.props.onLeaveInput();
  };

  handleChangeView = (view: View) => {
    Preferences.set(propView, view);
    this.setState({ view }, () => {
      this.focusRef.current?.focus();
    });
  };

  handleHideKeyboard = () => {
    this.setState(
      () => {
        Preferences.set(propView, View.Compact);
        return { view: View.Compact };
      },
      () => {
        this.focusRef.current?.focus();
      },
    );
  };

  handleHelp = () => {
    this.setState(
      {
        view: View.Normal,
        tour: true,
      },
      () => {
        this.props.onResetLesson();
        this.focusRef.current?.blur();
      },
    );
  };

  handleTourClose = () => {
    this.setState(
      {
        view: Preferences.get(propView),
        tour: false,
      },
      () => {
        this.props.onResetLesson();
        this.focusRef.current?.focus();
      },
    );
  };
}

function textSize(view: View) {
  switch (view) {
    case View.Normal:
      return "X0";
    case View.Compact:
      return "X1";
    case View.Bare:
      return "X2";
  }
}

const sizes = {
  [FontSize.S]: "X0",
  [FontSize.M]: "X1",
  [FontSize.L]: "X2",
  [FontSize.XL]: "X3",
} as const;
function PracticeLayout({
  state,
  view,
  focus,
  depressedKeys,
  toggledKeys,
  onHideKeyboard,
  controls,
  textInput,
  tour,
}: {
  readonly state: LessonState;
  readonly view: View;
  readonly focus: boolean;
  readonly depressedKeys: readonly string[];
  readonly toggledKeys: readonly string[];
  readonly onHideKeyboard: () => void;
  readonly controls: ReactNode;
  readonly textInput: ReactNode;
  readonly tour: ReactNode;
}) {
  const frame = useContext(PracticeFrameContext);
  return (
    <ScreenFrame
      title={
        frame.title ?? (
          <FormattedMessage id="t_Practice" defaultMessage="Practice" />
        )
      }
      context={frame.context}
      toolbar={controls}
      bottomBar={
        view === View.Bare ? (
          frame.status
        ) : (
          <>
            {frame.status}
            <Indicators state={state} />
          </>
        )
      }
    >
      <div id={names.textInput} className={studio.lesson}>
        <div className={studio.text}>{textInput}</div>
      </div>
      {view === View.Normal && (
        <div
          id={names.keyboard}
          className={`${studio.keyboard} ${visibilityStyles.keyboardContainer}`}
        >
          <HideKeyboardButton onClick={onHideKeyboard} />
          <DeferredKeyboardPresenter
            focus={focus}
            depressedKeys={depressedKeys}
            toggledKeys={toggledKeys}
            suffix={state.suffix}
            lastLesson={state.lastLesson}
          />
        </div>
      )}
      {tour}
    </ScreenFrame>
  );
}
