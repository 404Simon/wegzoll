import type { Game } from "@wegzoll/contracts";
import { onSceneEvent, useMatch } from "~/match/store.ts";
import type { Insets } from "~/scene/camera-rig.ts";
import type { World } from "~/scene/world.ts";
import { SceneHost } from "../scene-host.tsx";
import { showDeed } from "./selection.ts";

const CLASSIC_DAY = [0, 0, 0, 0, 0.25, 0.5, 0.75, 1, 1, 0.5] as const;

const hourOf = (game: Game): number =>
  game.settings.mode === "express"
    ? game.tollFactor - 1
    : (CLASSIC_DAY[(game.round - 1) % CLASSIC_DAY.length] ?? 0);

const connectMatch = (world: World): (() => void) => {
  const show = (game: Game | null) => {
    if (!game) return;
    world.setHour(hourOf(game));
    world.sync(game);
  };
  show(useMatch.getState().game);
  const stopScene = onSceneEvent((event, duration, game) => world.play(event, duration, game));
  const stopStore = useMatch.subscribe((state, before) => {
    if (state.game !== before.game) show(state.game);
  });
  return () => {
    stopScene();
    stopStore();
  };
};

export const BoardScene = ({ insets }: { readonly insets?: Insets }) => (
  <SceneHost connect={connectMatch} onTile={showDeed} {...(insets && { insets })} />
);
