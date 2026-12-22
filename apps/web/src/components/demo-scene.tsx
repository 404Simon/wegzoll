import { runDemo } from "~/match/demo.ts";
import { Playback } from "~/match/playback.ts";
import type { Insets } from "~/scene/camera-rig.ts";
import type { World } from "~/scene/world.ts";
import { SceneHost } from "./scene-host.tsx";

const connectDemo = (world: World): (() => void) =>
  runDemo(
    new Playback({
      onEvent: (event, duration, game) => world.play(event, duration, game),
      onGame: (game) => world.sync(game),
    }),
  );

export const DemoScene = ({ insets }: { readonly insets: Insets }) => (
  <SceneHost connect={connectDemo} insets={insets} />
);
