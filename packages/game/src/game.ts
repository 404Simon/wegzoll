import type {
  Action,
  Deed,
  Game,
  GameEvent,
  PlayerId,
  RuleError,
  Settings,
  Vehicle,
} from "@wegzoll/contracts";
import { perform, performTimeout } from "./actions.ts";
import { BOARD, isProperty, PROPERTY_TILES } from "./board.ts";
import { cardsOf } from "./cards.ts";
import { type Context, openContext } from "./draft.ts";
import { eventsDuration } from "./pacing.ts";
import { tradeError } from "./queries.ts";
import { randomTrick } from "./movement.ts";
import { shuffle } from "./random.ts";
import { startTurn } from "./turn.ts";

export interface NewPlayer {
  readonly id: PlayerId;
  readonly name: string;
  readonly vehicle: Vehicle;
  readonly bot: boolean;
}

export interface Applied {
  readonly game: Game;
  readonly events: ReadonlyArray<GameEvent>;
}

export type Outcome = Applied | { readonly error: RuleError };

const OPEN_AUCTION_SECONDS = 8;
const SEALED_AUCTION_SECONDS = 15;

const phaseSeconds = (game: Game): number => {
  switch (game.phase._tag) {
    case "Auction":
      return OPEN_AUCTION_SECONDS;
    case "SealedAuction":
      return SEALED_AUCTION_SECONDS;
    case "Over":
      return 0;
    default:
      return game.settings.turnSeconds;
  }
};

const close = (ctx: Context): Applied => {
  const { game, events, now } = ctx;
  if (ctx.deadlineStale) {
    const seconds = phaseSeconds(game);
    game.deadline = seconds === 0 ? null : now + eventsDuration(events) + seconds * 1000;
  }
  game.trades = game.trades.filter((trade) => !tradeError(game, trade));
  return { game, events };
};

const freshDeed = (): Deed => ({ owner: null, level: 0, mortgaged: false, festival: false });

const dealtDeeds = (players: number): number => (players <= 4 ? 3 : 2);

export const createGame = (
  settings: Settings,
  newPlayers: ReadonlyArray<NewPlayer>,
  seed: number,
  now: number,
): Applied => {
  const [players, afterPlayers] = shuffle(newPlayers, seed);
  const [radio, afterRadio] = shuffle(cardsOf("radio"), afterPlayers);
  const [postcard, afterPostcard] = shuffle(cardsOf("postcard"), afterRadio);
  const [dealt, rng] = shuffle(PROPERTY_TILES, afterPostcard);
  const first = players[0];
  if (!first) throw new RangeError("A game needs players");
  const express = settings.mode === "express";
  const game: Game = {
    settings,
    players: players.map((player) => ({
      ...player,
      autopilot: false,
      cash: settings.startingCash,
      tile: 0,
      jam: 0,
      passes: 0,
      bankrupt: false,
      breakdowns: 0,
      shield: false,
      sitsOut: false,
      tricks: [],
    })),
    deeds: BOARD.map((tile) => (isProperty(tile) ? freshDeed() : null)),
    turn: {
      player: first.id,
      doubles: 0,
      dice: null,
      rollAgain: false,
      trickPlayed: false,
      tradeOffered: false,
      builds: 0,
      pendingSteps: 0,
      pendingExpress: false,
    },
    phase: { _tag: "Roll" },
    debts: [],
    trades: [],
    nextTradeId: 1,
    pot: 0,
    round: 1,
    headline: null,
    tollFactor: 1,
    roadblocks: [],
    startedAt: now,
    endsAt: express ? now + settings.minutes * 60_000 : null,
    finalRound: false,
    deadline: null,
    pausedAt: null,
    secrets: { rng, radio, postcard },
  };
  const ctx = openContext(game, now);
  if (express) dealOpeningHands(ctx, dealt);
  startTurn(ctx, first.id);
  return close(ctx);
};

const dealOpeningHands = (ctx: Context, tiles: ReadonlyArray<number>): void => {
  const { players, deeds } = ctx.game;
  const count = dealtDeeds(players.length);
  for (const [index, tile] of tiles.slice(0, count * players.length).entries()) {
    const player = players[index % players.length];
    const deed = deeds[tile];
    if (!player || !deed) continue;
    deed.owner = player.id;
    ctx.events.push({ _tag: "Dealt", player: player.id, tile });
  }
  for (const player of players) {
    player.tricks.push(randomTrick(ctx), randomTrick(ctx));
  }
};

export const applyAction = (game: Game, player: PlayerId, action: Action, now: number): Outcome => {
  if (game.pausedAt !== null) return { error: "paused" };
  const ctx = openContext(game, now);
  const error = perform(ctx, player, action);
  return error ? { error } : close(ctx);
};

export const applyTimeout = (game: Game, now: number): Applied => {
  if (game.pausedAt !== null || game.deadline === null || now < game.deadline) {
    return { game, events: [] };
  }
  const ctx = openContext(game, now);
  performTimeout(ctx);
  return close(ctx);
};

export const pauseGame = (game: Game, now: number): Game =>
  game.pausedAt === null ? { ...game, pausedAt: now } : game;

export const resumeGame = (game: Game, now: number): Game => {
  if (game.pausedAt === null) return game;
  const shift = now - game.pausedAt;
  const later = (time: number | null) => (time === null ? null : time + shift);
  return {
    ...game,
    pausedAt: null,
    deadline: later(game.deadline),
    endsAt: later(game.endsAt),
  };
};

export const setAutopilot = (game: Game, player: PlayerId, on: boolean): Game => ({
  ...game,
  players: game.players.map((candidate) =>
    candidate.id === player ? { ...candidate, autopilot: on } : candidate,
  ),
});
