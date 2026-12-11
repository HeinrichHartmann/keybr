import { test } from "node:test";
import { Font } from "@keybr/textinput";
import { render } from "@testing-library/react";
import { equal } from "rich-assert";
import { FocusBand } from "./FocusBand.tsx";

test("the band follows the typing position across a separator and back", () => {
  const band = (position: number) => (
    <FocusBand
      font={Font.default}
      direction="ltr"
      text={"A🌙 still\nnight."}
      position={position}
    />
  );
  const r = render(band(2));
  equal(r.container.querySelector("strong")?.textContent, "A🌙");
  r.rerender(band(3));
  equal(r.container.textContent, "A🌙stillnight.");
  equal(r.container.querySelector("strong")?.textContent, "still");
  r.rerender(band(9));
  equal(r.container.querySelector("strong")?.textContent, "night.");
  r.rerender(band(1));
  equal(r.container.querySelector("strong")?.textContent, "A🌙");
  r.unmount();
});

test("the band retains three neighbors on each side in reading order", () => {
  const r = render(
    <FocusBand
      font={Font.default}
      direction="ltr"
      text="a b c d e f g h i"
      position={8}
    />,
  );
  const head = r.container.querySelector("strong")!;
  equal(head.textContent, "e");
  equal(head.previousElementSibling?.textContent, "bcd");
  equal(head.nextElementSibling?.textContent, "fgh");
  r.unmount();
});
