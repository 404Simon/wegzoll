import type { ReactNode } from "react";
import { useIsCompact } from "~/lib/use-media.ts";
import type { Insets } from "~/scene/camera-rig.ts";
import { DemoScene } from "./demo-scene.tsx";
import { PreferencesTool } from "./preferences-tool.tsx";

const BESIDE_PANEL: Insets = { left: 500, right: 0, top: 0, bottom: 0 };

export const SidePage = ({ children }: { readonly children: ReactNode }) => {
  const isCompact = useIsCompact();
  return (
    <main className="fixed inset-0">
      {!isCompact && <DemoScene insets={BESIDE_PANEL} />}
      <div className="absolute top-5 right-5 z-10 rounded-2xl bg-paper p-1 shadow-card max-[820px]:hidden">
        <PreferencesTool />
      </div>
      <div className="absolute inset-y-0 left-0 w-full overflow-y-auto bg-paper min-[821px]:inset-y-5 min-[821px]:left-5 min-[821px]:w-120 min-[821px]:rounded-3xl min-[821px]:shadow-2xl">
        <div className="mx-auto max-w-lg px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6">
          <div className="absolute top-4 right-4 min-[821px]:hidden">
            <PreferencesTool />
          </div>
          {children}
        </div>
      </div>
    </main>
  );
};
