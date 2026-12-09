import { type ComponentType, lazy } from "react";

export type PageComponents = {
  readonly practice: ComponentType;
  readonly profile: ComponentType;
  readonly typingTest: ComponentType;
  readonly help: ComponentType;
  readonly layouts: ComponentType;
};

export const lazyPages: PageComponents = {
  practice: lazy(() => import("./practice.tsx")),
  profile: lazy(() => import("./profile.tsx")),
  typingTest: lazy(() => import("./typing-test.tsx")),
  help: lazy(() => import("./help.tsx")),
  layouts: lazy(() => import("./layouts.tsx")),
};
