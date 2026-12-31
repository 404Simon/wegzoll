import { PlayerId, type Settings, type Vehicle } from "@wegzoll/contracts";
import {
  applyAction,
  applyTimeout,
  createGame,
  eventsDuration,
  type NewPlayer,
  nextBotMove,
} from "@wegzoll/game";
import type { Playback } from "./playback.ts";

const SETTINGS: Settings = {
  mode: "express",
  startingCash: 1500,
  turnSeconds: 20,
  auctions: true,
  restStopPot: false,
  doubleStart: false,
  manualTolls: false,
  minutes: 15,
};
const DRIVERS: ReadonlyArray<Vehicle> = ["scooter", "camper", "tractor", "taxi", "van"];
const PAUSE_MS = 700;

const drivers: ReadonlyArray<NewPlayer> = DRIVERS.map((vehicle) => ({
  id: PlayerId.make(vehicle),
  name: vehicle,
  vehicle,
  bot: true,
}));

export const runDemo = (playback: Playback): (() => void) => {
  let timer: ReturnType<typeof setTimeout>;
  let now = 0;
  const begin = () => createGame(SETTINGS, drivers, Math.floor(Math.random() * 1e9), now);
  let { game, events } = begin();
  const step = () => {
    playback.push(game, events);
    const wait = eventsDuration(events) + PAUSE_MS;
    timer = setTimeout(() => {
      now += wait;
      if (game.phase._tag === "Over") {
        ({ game, events } = begin());
      } else {
        const move = nextBotMove(game);
        now = move ? now : Math.max(now, game.deadline ?? now);
        const next = move
          ? applyAction(game, move.player, move.action, now)
          : applyTimeout(game, now);
        ({ game, events } = "error" in next ? begin() : next);
      }
      step();
    }, wait);
  };
  step();
  return () => {
    clearTimeout(timer);
    playback.stop();
  };
};
