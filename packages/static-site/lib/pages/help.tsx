import { HelpPage } from "@keybr/page-help";
import { Pages, ScreenFrame } from "@keybr/pages-shared";
import { useIntl } from "react-intl";

export default function Page() {
  const { formatMessage } = useIntl();
  return (
    <ScreenFrame title={formatMessage(Pages.help.title)}>
      <HelpPage framed={true} />
    </ScreenFrame>
  );
}
