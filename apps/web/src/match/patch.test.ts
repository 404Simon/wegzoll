import { type Game, PlayerId, type Settings, Vehicle } from "@wegzoll/contracts";
import { applyAction, applyTimeout, createGame, eventsDuration, nextBotMove } from "@wegzoll/game";
import { describe, expect, it } from "vite-plus/test";
import { patchGame } from "./patch.ts";

const SETTINGS: Settings = {
  mode: "classic",
  startingCash: 1500,
  turnSeconds: 0,
  auctions: true,
  restStopPot: true,
  doubleStart: true,
  manualTolls: false,
  minutes: 15,
};

const PLAYERS = Vehicle.literals.slice(0, 4).map((vehicle) => ({
  id: PlayerId.make(vehicle),
  name: vehicle,
  vehicle,
  bot: true,
}));

const visible = (game: Game) => ({
  tiles: game.players.map((player) => player.tile),
  deeds: game.deeds.map((deed) => deed && [deed.owner, deed.level]),
  round: game.round,
  tollFactor: game.tollFactor,
  roadblocks: game.roadblocks,
});

const cash = (game: Game) => game.players.map((player) => player.cash);

const SETTLED_BY_FINAL_STATE = new Set([
  "WentBankrupt",
  "TradeAccepted",
  "Demolished",
  "Mortgaged",
  "Redeemed",
  "Built",
  "TrickPlayed",
]);

const replay = (settings: Settings, seed: number, moves: number): number => {
  let { game } = createGame(settings, PLAYERS, seed, 0);
  let now = 0;
  let compared = 0;
  for (let index = 0; index < moves && game.phase._tag !== "Over"; index += 1) {
    const move = nextBotMove(game);
    now = move ? now + 900 : Math.max(now, game.deadline ?? now);
    const outcome = move
      ? applyAction(game, move.player, move.action, now)
      : applyTimeout(game, now);
    if ("error" in outcome) throw new Error(outcome.error);
    now += eventsDuration(outcome.events);
    const tags = outcome.events.map((event) => event._tag);
    if (!tags.some((tag) => SETTLED_BY_FINAL_STATE.has(tag))) {
      const patched = outcome.events.reduce(patchGame, game);
      expect(visible(patched)).toEqual(visible(outcome.game));
      expect(cash(patched)).toEqual(cash(outcome.game));
      compared += 1;
    }
    ({ game } = outcome);
  }
  return compared;
};

describe("patching the shown game event by event", () => {
  it.each([1, 2, 3])("ends where the server is in classic (seed %i)", (seed) => {
    expect(replay(SETTINGS, seed, 400)).toBeGreaterThan(100);
  });

  it.each([1, 2, 3])("ends where the server is in express (seed %i)", (seed) => {
    expect(replay({ ...SETTINGS, mode: "express", turnSeconds: 20 }, seed, 400)).toBeGreaterThan(
      50,
    );
  });
});
