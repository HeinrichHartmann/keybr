// Must stay first: the app may only see the storage of the active profile.
import "./profile-boot.ts";
import "./entry.less";
import "../../keybr-pages-server/assets/favicon-16x16.png";
import "../../keybr-pages-server/assets/favicon-32x32.png";
import "../../keybr-pages-server/assets/favicon-96x96.png";
import { main } from "./App.tsx";
import { activeProfileId, themeCookieKey } from "./profiles.ts";
import { applyThemeAttributes } from "./theme.ts";

applyThemeAttributes(
  document.documentElement,
  document.cookie,
  themeCookieKey(activeProfileId()),
);
main();
