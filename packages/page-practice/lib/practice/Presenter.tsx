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
import { type Focusable } from "@keybr/widget";
import { createRef, PureComponent, type ReactNode, useContext } from "react";
import { FormattedMessage } from "react-intl";
import { Controls } from "./Controls.tsx";
import { FocusBand } from "./FocusBand.tsx";
import { PracticeFrameContext } from "./frame.ts";
import { Indicators } from "./Indicators.tsx";
import * as visibilityStyles from "./keyboard-visibility.module.less";
import {
  hasKeyboard,
  hasStatistics,
  HideKeyboardButton,
  practiceView,
  propView,
  View,
} from "./keyboard-visibility.tsx";
import { DeferredKeyboardPresenter } from "./KeyboardPresenter.tsx";
import { PracticePassage } from "./PracticePassage.tsx";
import { PracticeTour } from "./PracticeTour.tsx";
import { type LessonState } from "./state/index.ts";
import * as studio from "./Studio.module.less";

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
  readonly focusBand: boolean;
  readonly view: View;
  readonly tour: boolean;
  readonly focus: boolean;
};

export class Presenter extends PureComponent<Props, State> {
  readonly focusRef = createRef<Focusable>();

  override state: State = {
    focusBand: false,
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
            focusBand={this.state.focusBand}
            onToggleFocusBand={() =>
              this.setState(
                ({ focusBand }) => ({ focusBand: !focusBand }),
                () => this.focusRef.current?.focus(),
              )
            }
            onChangeView={handleChangeView}
            onResumeTyping={() => this.focusRef.current?.focus()}
            onResetLesson={handleResetLesson}
            onSkipLesson={handleSkipLesson}
            onHelp={handleHelp}
          />
        }
        textInput={
          <PracticePassage
            id={names.textInput}
            keyboardVisible={hasKeyboard(view)}
            band={
              this.state.focusBand &&
              !tour && (
                <FocusBand
                  text={lines.text}
                  position={state.textInput.pos}
                  direction={this.props.display.language.direction}
                  font={this.props.display.font}
                />
              )
            }
            focusRef={this.focusRef}
            settings={this.props.display}
            lines={lines}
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
    this.handleChangeView(practiceView(false, hasStatistics(this.state.view)));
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
      className={hasKeyboard(view) ? studio.keyboardFrame : undefined}
      title={
        frame.title ?? (
          <FormattedMessage id="t_Practice" defaultMessage="Practice" />
        )
      }
      context={frame.context}
      titleActions={frame.titleActions}
      toolbar={controls}
      includesAppearanceTool={true}
      bottomBar={
        !hasStatistics(view) ? (
          frame.status
        ) : (
          <>
            {frame.status}
            <Indicators state={state} />
          </>
        )
      }
    >
      <div className={studio.stage}>
        {textInput}
        {hasKeyboard(view) && (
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
      </div>
      {tour}
    </ScreenFrame>
  );
}
