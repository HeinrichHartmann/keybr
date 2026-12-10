import { AppearanceToolContext } from "@keybr/pages-shared";
import { Icon, IconButton } from "@keybr/widget";
import { mdiPaletteOutline } from "@mdi/js";
import { lazy, type ReactNode, Suspense, useState } from "react";
import { useIntl } from "react-intl";

const AppearanceDialog = lazy(() => import("./AppearanceDialog.tsx"));

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const label = useIntl().locale.startsWith("de")
    ? "Darstellung"
    : "Appearance";
  return (
    <AppearanceToolContext.Provider
      value={
        <IconButton
          title={label}
          aria-label={label}
          icon={<Icon shape={mdiPaletteOutline} />}
          onClick={() => setOpen(true)}
        />
      }
    >
      {children}
      {open && (
        <Suspense>
          <AppearanceDialog title={label} close={() => setOpen(false)} />
        </Suspense>
      )}
    </AppearanceToolContext.Provider>
  );
}
