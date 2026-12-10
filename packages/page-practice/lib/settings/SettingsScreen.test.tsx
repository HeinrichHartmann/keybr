import { test } from "node:test";
import { FakeIntlProvider } from "@keybr/intl";
import { FakePhoneticModel } from "@keybr/phonetic-model";
import { PhoneticModelLoader } from "@keybr/phonetic-model-loader";
import { FakeResultContext, ResultFaker } from "@keybr/result";
import { FakeSettingsContext } from "@keybr/settings";
import { fireEvent, render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { equal, isNotNull, isNull } from "rich-assert";
import { SettingsScreen } from "./SettingsScreen.tsx";

const faker = new ResultFaker();

test("render", async () => {
  PhoneticModelLoader.loader = FakePhoneticModel.loader;

  const r = render(
    <FakeIntlProvider>
      <FakeSettingsContext>
        <FakeResultContext initialResults={faker.nextResultList(100)}>
          <SettingsScreen />
        </FakeResultContext>
      </FakeSettingsContext>
    </FakeIntlProvider>,
  );

  isNotNull(await r.findByText("Lessons"));
  isNotNull(await r.findByText("Typing"));
  isNotNull(await r.findByText("Keyboard"));
  isNotNull(await r.findByText("Miscellaneous"));

  fireEvent.click(r.getByText("Lessons"));

  isNotNull(r.queryByText("Lesson options"));
  isNotNull(r.queryByText("Lesson preview"));

  fireEvent.click(r.getByText("Typing"));

  isNotNull(r.queryByText("Typing options"));
  isNull(
    r.queryByRole("button", { name: /explain settings|hide explanations/i }),
  );
  const help = r.getByRole("button", {
    name: "Help",
    description: /If enabled, the text cursor stops advancing/,
  });
  const panel = document.getElementById(help.getAttribute("aria-controls")!)!;
  equal(panel.hidden, true);
  await userEvent.hover(help);
  equal(panel.hidden, false);
  await userEvent.unhover(help);
  equal(panel.hidden, true);
  await userEvent.click(help);
  equal(panel.hidden, false);
  await userEvent.keyboard("{Escape}");
  equal(panel.hidden, true);
  equal(document.activeElement, help);

  fireEvent.click(r.getByText("Keyboard"));

  isNotNull(r.queryByText("Options"));
  isNotNull(r.queryByText("Preview"));

  fireEvent.click(r.getByText("Miscellaneous"));

  isNotNull(r.queryByText("Interface options"));

  r.unmount();
});
