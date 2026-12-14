import { KeyboardProvider } from "@keybr/keyboard";
import { lessonProps, LessonType } from "@keybr/lesson";
import {
  KeyboardSettings,
  LessonSettings,
  MiscSettings,
} from "@keybr/page-practice";
import { TextGeneratorSettings } from "@keybr/page-typing-test";
import { ScreenFrame } from "@keybr/pages-shared";
import { ResultLoader } from "@keybr/result-loader";
import { SettingsContext, useSettings } from "@keybr/settings";
import { TypingBehaviorSettings } from "@keybr/textinput-ui";
import { Tab, TabList } from "@keybr/widget";
import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useLocation } from "react-router";
import { selectBook } from "./library.ts";

export default function PreferencesPage() {
  const de = useIntl().locale.startsWith("de");
  const title = de ? "Einstellungen" : "Preferences";
  const { state } = useLocation();
  const from = state?.from;
  const [tab, select] = useState(from === "/typing-test" ? 1 : 0);
  const { settings, updateSettings } = useSettings();
  const [mode, setMode] = useState(() => {
    switch (
      from === "/scratch" || from?.startsWith("/custom/") ? "/custom" : from
    ) {
      case "/guided":
        return LessonType.GUIDED;
      case "/words":
        return LessonType.WORDLIST;
      case "/custom":
        return LessonType.CUSTOM;
      case "/books":
        return LessonType.BOOKS;
      default:
        return settings.get(lessonProps.type);
    }
  });
  const scoped = useMemo(
    () => settings.set(lessonProps.type, mode),
    [mode, settings],
  );
  useEffect(() => {
    document.title = title;
  }, [title]);
  return (
    <ScreenFrame title={title}>
      <KeyboardProvider>
        <TabList selectedIndex={tab} onSelect={select}>
          <Tab label={de ? "Lektionen" : "Lessons"}>
            <ResultLoader>
              <SettingsContext.Provider
                value={{
                  settings: scoped,
                  updateSettings: (next) => {
                    setMode(next.get(lessonProps.type));
                    const book = next.get(lessonProps.books.book);
                    updateSettings(
                      book !== scoped.get(lessonProps.books.book)
                        ? selectBook(next, book)
                        : next,
                    );
                  },
                }}
              >
                <LessonSettings />
              </SettingsContext.Provider>
            </ResultLoader>
          </Tab>
          <Tab label={de ? "Schreibtest" : "Typing test"}>
            <TextGeneratorSettings />
          </Tab>
          <Tab label={de ? "Eingabe" : "Input"}>
            <TypingBehaviorSettings />
            <KeyboardSettings inputOnly={true} />
            <MiscSettings />
          </Tab>
        </TabList>
      </KeyboardProvider>
    </ScreenFrame>
  );
}
