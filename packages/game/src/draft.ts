import type { Game, GameEvent, Phase, Player, PlayerId } from "@wegzoll/contracts";

type Primitive = string | number | boolean | null | undefined;

export type Draft<T> = T extends Primitive ? T : { -readonly [K in keyof T]: Draft<T[K]> };

export interface Context {
  readonly game: Draft<Game>;
  readonly events: Array<GameEvent>;
  readonly now: number;
  deadlineStale: boolean;
}

export const openContext = (game: Game, now: number): Context => ({
  game: structuredClone(game) as Draft<Game>,
  events: [],
  now,
  deadlineStale: false,
});

export const enter = (ctx: Context, phase: Phase): void => {
  ctx.game.phase = structuredClone(phase) as Draft<Phase>;
  ctx.deadlineStale = true;
};

export const playerIn = (game: Draft<Game>, id: PlayerId): Draft<Player> => {
  const player = game.players.find((candidate) => candidate.id === id);
  if (!player) throw new RangeError(`No player ${id}`);
  return player;
};
