import { test } from "node:test";
import { FakeHttpResponse, useAdapter } from "@fastr/fetch";
import { FakeIntlProvider } from "@keybr/intl";
import { lessonProps, LessonType } from "@keybr/lesson";
import { FakePhoneticModel } from "@keybr/phonetic-model";
import { PhoneticModelLoader } from "@keybr/phonetic-model-loader";
import { FakeResultContext, ResultFaker } from "@keybr/result";
import { FakeSettingsContext, Settings } from "@keybr/settings";
import { PortalContainer } from "@keybr/widget";
import { fireEvent, render, waitFor } from "@testing-library/react";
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
          <PortalContainer />
        </FakeResultContext>
      </FakeSettingsContext>
    </FakeIntlProvider>,
  );

  isNotNull(await r.findByTitle("Change lesson settings", { exact: false }));
  includes(r.container.textContent!, "abcdefghij");
  equal(r.queryByRole("slider", { name: "Words per lesson" }), null);
  await userEvent.click(
    r.getByRole("button", { name: /20 words: Words per lesson/ }),
  );
  const slider = r.getByRole("slider", {
    name: "Words per lesson",
  }) as HTMLInputElement;
  slider.stepDown();
  equal(slider.valueAsNumber, 10);
  fireEvent.change(slider, {
    target: { value: "30" },
  });
  await waitFor(() =>
    equal(r.container.textContent?.match(/abcdefghij/g)?.length, 30),
  );
  isNotNull(r.queryByRole("button", { name: /30 words: Words per lesson/ }));

  r.unmount();
});

test("view, font size and sound changes preserve the current passage", async (t) => {
  const previous = useAdapter(
    FakeHttpResponse.of(new Blob([], { type: "audio/mpeg" }), {
      headers: { "Content-Type": "audio/mpeg" },
    }),
  );
  t.after(() => {
    useAdapter(previous);
  });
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
          <PortalContainer />
        </FakeResultContext>
      </FakeSettingsContext>
    </FakeIntlProvider>,
  );

  isNotNull(await r.findByRole("heading", { name: "Host title", level: 1 }));
  isNotNull(r.queryByRole("button", { name: "host-tool" }));
  const input = r.container.querySelector("textarea");
  isNotNull(input);
  const switchView = r.getByRole("combobox", { name: "View" });
  await userEvent.type(input!, "abc");
  for (const name of ["Text only", "Keyboard", "Metrics"]) {
    await userEvent.selectOptions(switchView, r.getByRole("option", { name }));
    equal(r.container.querySelector("textarea"), input);
    equal(document.activeElement, input);
    isNotNull(r.queryByText("abc", { selector: "span" }));
  }
  await userEvent.selectOptions(
    r.getByLabelText("Font size"),
    r.getByRole("option", { name: "L" }),
  );
  const speaker = r.getByRole("button", { name: "Keyboard sounds" });
  await userEvent.click(speaker);
  equal((r.getByLabelText("Sound theme") as HTMLSelectElement).disabled, true);
  await userEvent.selectOptions(
    r.getByLabelText("Playback"),
    r.getByRole("option", { name: "Errors" }),
  );
  await userEvent.selectOptions(r.getByLabelText("Sound theme"), "music");
  await userEvent.keyboard("{Escape}");
  equal(document.activeElement, speaker);
  await userEvent.click(input!);
  await userEvent.keyboard("d");
  isNotNull(r.queryByText("abcd", { selector: "span" }));

  r.unmount();
});
