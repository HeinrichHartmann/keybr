import { ScreenFrame } from "@keybr/pages-shared";
import { TypingSettings } from "@keybr/textinput-ui";
import {
  Button,
  Field,
  FieldList,
  Icon,
  Tab,
  TabList,
  useView,
} from "@keybr/widget";
import { mdiCheckCircle } from "@mdi/js";
import { useState } from "react";
import { views } from "../views.tsx";
import { TextGeneratorSettings } from "./settings/TextGeneratorSettings.tsx";
import { typingTestTitle } from "./title.tsx";

export function SettingsScreen() {
  const { setView } = useView(views);
  const [tabIndex, setTabIndex] = useState(0);

  return (
    <ScreenFrame
      title={typingTestTitle}
      toolbar={
        <Button
          icon={<Icon shape={mdiCheckCircle} />}
          label="Done"
          onClick={() => {
            setView("test");
          }}
        />
      }
    >
      <TabList
        selectedIndex={tabIndex}
        onSelect={(tabIndex) => {
          setTabIndex(tabIndex);
        }}
      >
        <Tab label="Text">
          <TextGeneratorSettings />
        </Tab>

        <Tab label="Typing">
          <TypingSettings />
        </Tab>
      </TabList>
    </ScreenFrame>
  );
}
