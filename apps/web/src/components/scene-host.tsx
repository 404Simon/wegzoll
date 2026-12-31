import { useEffect, useRef, useState } from "react";
import { useText } from "~/i18n/index.ts";
import { usePreferences } from "~/lib/preferences.ts";
import type { Insets } from "~/scene/camera-rig.ts";
import type { World } from "~/scene/world.ts";

const NO_INSETS: Insets = { left: 0, right: 0, top: 0, bottom: 0 };

interface SceneHostProps {
  readonly insets?: Insets;
  readonly onTile?: (tile: number) => void;
  readonly connect: (world: World) => () => void;
}

export const SceneHost = ({ insets = NO_INSETS, onTile, connect }: SceneHostProps) => {
  const host = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const text = useText();
  const frameRate = usePreferences((state) => state.frameRate);

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    let isGone = false;
    let created: World | undefined;
    const open = async () => {
      const { World } = await import("~/scene/world.ts");
      if (isGone) return;
      const isCompact = window.matchMedia("(max-width: 820px)").matches;
      const next = await World.create(element, { isCompact, ...(onTile && { onTile }) });
      if (isGone) {
        next.dispose();
        return;
      }
      created = next;
      setWorld(next);
    };
    open().catch(() => setHasFailed(true));
    return () => {
      isGone = true;
      created?.dispose();
      setWorld(null);
    };
  }, [onTile]);

  useEffect(() => (world ? connect(world) : undefined), [world, connect]);
  useEffect(() => world?.setInsets(insets), [world, insets]);
  useEffect(() => world?.setFrameRate(frameRate), [world, frameRate]);

  return (
    <div
      ref={host}
      className="absolute inset-0 bg-linear-to-b from-[#8cc3e0] to-[#dcecf0]"
      data-scene={world ? "ready" : "loading"}
    >
      {hasFailed && (
        <p className="absolute inset-x-0 top-1/2 mx-auto max-w-sm rounded-2xl bg-paper p-5 text-center font-semibold">
          {text.noScene}
        </p>
      )}
    </div>
  );
};
