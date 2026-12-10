import { LayoutsPage } from "@keybr/page-layouts";
import { Pages, ScreenFrame } from "@keybr/pages-shared";
import { useIntl } from "react-intl";

export default function Page() {
  const { formatMessage } = useIntl();
  return (
    <ScreenFrame title={formatMessage(Pages.layouts.title)}>
      <LayoutsPage framed={true} />
    </ScreenFrame>
  );
}
