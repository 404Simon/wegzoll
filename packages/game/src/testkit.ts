import {
  type Action,
  type Game,
  type GameEvent,
  type Incident,
  PlayerId,
  type Settings,
  type Trick,
  type Vehicle,
} from "@wegzoll/contracts";
import { nextBotMove } from "./bot.ts";
import { applyAction, applyTimeout, createGame, type NewPlayer } from "./game.ts";
import { botDelay, eventsDuration } from "./pacing.ts";

const VEHICLES: ReadonlyArray<Vehicle> = ["scooter", "van", "taxi", "tractor", "cab", "camper"];

export const CLASSIC: Settings = {
  mode: "classic",
  startingCash: 1500,
  turnSeconds: 0,
  auctions: true,
  restStopPot: false,
  doubleStart: false,
  manualTolls: false,
  minutes: 15,
};

export const EXPRESS: Settings = { ...CLASSIC, mode: "express", turnSeconds: 20 };

export const seats = (count: number, bot = false): ReadonlyArray<NewPlayer> =>
  Array.from({ length: count }, (_, index) => ({
    id: PlayerId.make(`p${index}`),
    name: `Player ${index}`,
    vehicle: VEHICLES[index % VEHICLES.length] ?? "scooter",
    bot,
  }));

export const newGame = (settings = CLASSIC, players = 2, seed = 1): Game =>
  createGame(settings, seats(players), seed, 0).game;

export const act = (game: Game, player: PlayerId, action: Action, now = 0): Game => {
  const outcome = applyAction(game, player, action, now);
  if ("error" in outcome) throw new Error(`${action._tag} rejected: ${outcome.error}`);
  return outcome.game;
};

export const withPlayer = (
  game: Game,
  player: PlayerId,
  patch: Partial<Game["players"][number]>,
): Game => ({
  ...game,
  players: game.players.map((candidate) =>
    candidate.id === player ? { ...candidate, ...patch } : candidate,
  ),
});

export const withDeeds = (
  game: Game,
  tiles: ReadonlyArray<number>,
  patch: Partial<NonNullable<Game["deeds"][number]>>,
): Game => ({
  ...game,
  deeds: game.deeds.map((deed, tile) =>
    deed && tiles.includes(tile) ? { ...deed, ...patch } : deed,
  ),
});

export const withTrick = (game: Game, player: PlayerId, trick: Trick): Game =>
  withPlayer(game, player, { tricks: [trick] });

const CRUISE: Action = {
  _tag: "PlayTrick",
  trick: "cruise",
  tile: null,
  target: null,
  steps: null,
};
const RNG_ATTEMPTS = 2_000;

export const driveTo = (
  game: Game,
  tile: number,
  { steps = 1, incident = null }: { steps?: number; incident?: Incident | null } = {},
): Game => {
  const { secrets } = game;
  if (!secrets) throw new Error("A redacted game cannot be played");
  const id = game.turn.player;
  const placed = withPlayer(game, id, { tile: tile - steps, tricks: ["cruise"] });
  for (let rng = 0; rng < RNG_ATTEMPTS; rng += 1) {
    const seeded = { ...placed, secrets: { ...secrets, rng } };
    const outcome = applyAction(seeded, id, { ...CRUISE, steps }, 0);
    if ("error" in outcome) throw new Error(`Cruise rejected: ${outcome.error}`);
    const happened = outcome.events.find((event) => event._tag === "IncidentHappened");
    if ((happened?.incident ?? null) === incident) return outcome.game;
  }
  throw new Error(`${incident ?? "A quiet stop"} never happens on tile ${tile}`);
};

export interface Playthrough {
  readonly game: Game;
  readonly minutes: number;
  readonly turns: number;
  readonly tags: ReadonlySet<GameEvent["_tag"]>;
}

export const playOut = (
  settings: Settings,
  players: number,
  seed: number,
  inspect: (game: Game) => void,
  maxMoves = 20_000,
): Playthrough => {
  let { game, events } = createGame(settings, seats(players, true), seed, 0);
  let now = eventsDuration(events);
  let turns = 0;
  const tags = new Set<GameEvent["_tag"]>();
  for (let moves = 0; moves < maxMoves && game.phase._tag !== "Over"; moves += 1) {
    const move = nextBotMove(game);
    now = move ? now + botDelay(game) : Math.max(now, game.deadline ?? now);
    const outcome = move
      ? applyAction(game, move.player, move.action, now)
      : applyTimeout(game, now);
    if ("error" in outcome) {
      throw new Error(`Bot move ${JSON.stringify(move)} rejected: ${outcome.error}`);
    }
    ({ game, events } = outcome);
    for (const event of events) tags.add(event._tag);
    turns += events.filter((event) => event._tag === "TurnStarted").length;
    now += eventsDuration(events);
    inspect(game);
  }
  return { game, minutes: now / 60_000, turns, tags };
};
