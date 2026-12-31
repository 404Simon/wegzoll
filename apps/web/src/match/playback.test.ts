import { type Game, type GameEvent, PlayerId, type Settings } from "@wegzoll/contracts";
import { createGame } from "@wegzoll/game";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { Playback } from "./playback.ts";

const SETTINGS: Settings = {
  mode: "classic",
  startingCash: 1500,
  turnSeconds: 0,
  auctions: true,
  restStopPot: false,
  doubleStart: false,
  manualTolls: false,
  minutes: 15,
};

const [first, second] = [PlayerId.make("a"), PlayerId.make("b")];
const { game } = createGame(
  SETTINGS,
  [
    { id: first, name: "A", vehicle: "taxi", bot: false },
    { id: second, name: "B", vehicle: "cab", bot: false },
  ],
  1,
  0,
);
const drove: GameEvent = { _tag: "Drove", player: first, from: 0, steps: 5 };
const arrived: Game = {
  ...game,
  players: game.players.map((player) => (player.id === first ? { ...player, tile: 5 } : player)),
};

const record = () => {
  const events: Array<string> = [];
  const shown: Array<{ readonly game: Game; readonly isSettled: boolean }> = [];
  const playback = new Playback({
    onEvent: (event) => events.push(event._tag),
    onGame: (next, isSettled) => shown.push({ game: next, isSettled }),
  });
  return { events, shown, playback };
};

describe("playback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("document", { hidden: false });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("shows the first state at once and later ones after their animation", () => {
    const { events, shown, playback } = record();
    playback.push(game, [drove]);
    expect(events).toEqual([]);
    expect(shown.at(-1)).toEqual({ game, isSettled: true });
    playback.push(arrived, [drove]);
    expect(events).toEqual(["Drove"]);
    expect(shown).toHaveLength(1);
    vi.runAllTimers();
    expect(shown.at(-1)).toEqual({ game: arrived, isSettled: true });
  });

  it("jumps ahead when it falls far behind", () => {
    const { shown, playback } = record();
    playback.push(game, []);
    for (let batch = 0; batch < 6; batch += 1) playback.push(arrived, [drove]);
    expect(shown.at(-1)).toEqual({ game: arrived, isSettled: true });
  });

  it("skips animations in a hidden tab", () => {
    vi.stubGlobal("document", { hidden: true });
    const { events, shown, playback } = record();
    playback.push(game, []);
    playback.push(arrived, [drove]);
    expect(events).toEqual([]);
    expect(shown.at(-1)).toEqual({ game: arrived, isSettled: true });
  });

  it("stays silent once stopped", () => {
    const { shown, playback } = record();
    playback.push(game, []);
    playback.push(arrived, [drove]);
    playback.stop();
    vi.runAllTimers();
    expect(shown).toHaveLength(1);
  });
});
