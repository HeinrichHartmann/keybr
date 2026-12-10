import { type PracticeFrame } from "@keybr/page-practice";
import { type ComponentType, lazy } from "react";
import { type CustomPracticeProps } from "./custom-text.tsx";

export type PageComponents = {
  readonly practice: ComponentType<PracticeFrame>;
  readonly customPractice: ComponentType<CustomPracticeProps>;
  readonly profile: ComponentType;
  readonly typingTest: ComponentType;
  readonly help: ComponentType;
  readonly layouts: ComponentType;
};

export const lazyPages: PageComponents = {
  practice: lazy(() => import("./practice.tsx")),
  customPractice: lazy(() => import("./custom-text.tsx")),
  profile: lazy(() => import("./profile.tsx")),
  typingTest: lazy(() => import("./typing-test.tsx")),
  help: lazy(() => import("./help.tsx")),
  layouts: lazy(() => import("./layouts.tsx")),
};
