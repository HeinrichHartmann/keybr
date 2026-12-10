import { useTheme } from "@keybr/themes";
import { Icon, IconButton } from "@keybr/widget";
import { mdiArrowCollapseAll, mdiArrowExpandAll } from "@mdi/js";
import { useIntl } from "react-intl";

export function FullscreenButton() {
  const { fullscreenState, toggleFullscreen } = useTheme();
  const { formatMessage } = useIntl();
  return (
    <IconButton
      icon={
        <Icon
          shape={fullscreenState ? mdiArrowCollapseAll : mdiArrowExpandAll}
        />
      }
      disabled={fullscreenState == null}
      title={
        fullscreenState
          ? formatMessage({
              id: "t_theme_Exit_fullscreen_",
              defaultMessage: "Exit full-screen mode.",
            })
          : formatMessage({
              id: "t_theme_Enter_fullscreen_",
              defaultMessage: "Enter full-screen mode.",
            })
      }
      onClick={toggleFullscreen}
    />
  );
}
