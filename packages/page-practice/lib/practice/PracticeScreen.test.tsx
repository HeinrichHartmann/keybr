import { test } from "node:test";
import { FakeIntlProvider } from "@keybr/intl";
import { lessonProps, LessonType } from "@keybr/lesson";
import { FakePhoneticModel } from "@keybr/phonetic-model";
import { PhoneticModelLoader } from "@keybr/phonetic-model-loader";
import { FakeResultContext, ResultFaker } from "@keybr/result";
import { FakeSettingsContext, Settings } from "@keybr/settings";
import { render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { equal, includes, isNotNull } from "rich-assert";
import { PracticeFrameContext } from "./frame.ts";
import { PracticeScreen } from "./PracticeScreen.tsx";

const faker = new ResultFaker();

test("render", async () => {
  PhoneticModelLoader.loader = FakePhoneticModel.loader;

  const r = render(
    <FakeIntlProvider>
      <FakeSettingsContext
        initialSettings={new Settings()
          .set(lessonProps.type, LessonType.CUSTOM)
          .set(lessonProps.customText.content, "abcdefghij")}
      >
        <FakeResultContext initialResults={faker.nextResultList(100)}>
          <PracticeScreen />
        </FakeResultContext>
      </FakeSettingsContext>
    </FakeIntlProvider>,
  );

  isNotNull(await r.findByTitle("Change lesson settings", { exact: false }));
  includes(r.container.textContent!, "abcdefghij");

  r.unmount();
});

test("switching the view keeps the typing surface and the host frame", async () => {
  PhoneticModelLoader.loader = FakePhoneticModel.loader;

  const r = render(
    <FakeIntlProvider>
      <FakeSettingsContext
        initialSettings={new Settings()
          .set(lessonProps.type, LessonType.CUSTOM)
          .set(lessonProps.customText.content, "abcdefghij")}
      >
        <FakeResultContext initialResults={faker.nextResultList(100)}>
          <PracticeFrameContext.Provider
            value={{ title: "Host title", toolbar: <button>host-tool</button> }}
          >
            <PracticeScreen />
          </PracticeFrameContext.Provider>
        </FakeResultContext>
      </FakeSettingsContext>
    </FakeIntlProvider>,
  );

  isNotNull(await r.findByRole("heading", { name: "Host title", level: 1 }));
  isNotNull(r.queryByRole("button", { name: "host-tool" }));
  const input = r.container.querySelector("textarea");
  isNotNull(input);
  const switchView = r.getByTitle("Switch the current interface layout.");
  await userEvent.type(input!, "abc");
  for (let i = 0; i < 3; i++) {
    await userEvent.click(switchView);
    equal(r.container.querySelector("textarea"), input);
    equal(document.activeElement, input);
    isNotNull(r.queryByText("abc", { selector: "span" }));
  }
  await userEvent.keyboard("d");
  isNotNull(r.queryByText("abcd", { selector: "span" }));

  r.unmount();
});
