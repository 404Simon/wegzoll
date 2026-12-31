import type {
  Game,
  GameEvent,
  MatchCode,
  MatchErrorCode,
  MatchStatus,
  MatchSummary,
  MatchView,
  PlayerId,
  Seat,
  SeatView,
  Settings,
  User,
  UserId,
  Vehicle,
} from "@wegzoll/contracts";
import { Vehicle as VehicleSchema } from "@wegzoll/contracts";
import {
  applyAction,
  createGame,
  pauseGame,
  resumeGame,
  setAutopilot,
  viewFor,
} from "@wegzoll/game";
import type { Command } from "@wegzoll/contracts";
import { Result } from "effect";

export interface Match {
  readonly code: MatchCode;
  readonly hostId: UserId;
  readonly settings: Settings;
  readonly seats: ReadonlyArray<Seat>;
  readonly game: Game | null;
  readonly updatedAt: number;
}

export interface Change {
  readonly match: Match;
  readonly events: ReadonlyArray<GameEvent>;
}

export interface Actor {
  readonly user: User;
  readonly now: number;
  readonly newId: string;
  readonly seed: number;
}

type Outcome = Result.Result<Change, MatchErrorCode>;

export const MAX_SEATS = VehicleSchema.literals.length;
const MIN_SEATS = 2;
const BOT_NAMES = [
  "Greta",
  "Matteo",
  "Femke",
  "Yusuf",
  "Resi",
  "Karle",
  "Colette",
  "Nigel",
  "Ingrid",
] as const;

const changed = (match: Match, events: ReadonlyArray<GameEvent> = []): Outcome =>
  Result.succeed({ match, events });

export const statusOf = (match: Match): MatchStatus => {
  if (!match.game) return "lobby";
  if (match.game.phase._tag === "Over") return "finished";
  return match.game.pausedAt === null ? "running" : "paused";
};

export const seatOf = (match: Match, userId: UserId | null): Seat | undefined =>
  userId === null ? undefined : match.seats.find((seat) => seat.userId === userId);

const freeVehicle = (match: Match): Vehicle | undefined =>
  VehicleSchema.literals.find((vehicle) => match.seats.every((seat) => seat.vehicle !== vehicle));

const takeSeat = (match: Match, id: string, name: string, userId: UserId | null): Outcome => {
  const vehicle = freeVehicle(match);
  if (!vehicle) return Result.fail("match-full");
  const seat: Seat = { id: id as PlayerId, name, vehicle, userId, wins: 0 };
  return changed({ ...match, seats: [...match.seats, seat] });
};

export const join = (match: Match, actor: Actor): Outcome => {
  if (seatOf(match, actor.user.id)) return changed(match);
  if (match.game) return Result.fail("match-started");
  return takeSeat(match, actor.newId, actor.user.username, actor.user.id);
};

export const leave = (
  match: Match,
  userId: UserId,
): Result.Result<Change | null, MatchErrorCode> => {
  const seat = seatOf(match, userId);
  if (!seat) return Result.fail("not-in-match");
  const seats = match.game
    ? match.seats.map((other) => (other === seat ? { ...other, userId: null } : other))
    : match.seats.filter((other) => other !== seat);
  const heir = seats.find((other) => other.userId !== null)?.userId;
  if (!heir) return Result.succeed(null);
  const game = match.game && {
    ...match.game,
    players: match.game.players.map((player) =>
      player.id === seat.id ? { ...player, bot: true } : player,
    ),
  };
  const hostId = match.hostId === userId ? heir : match.hostId;
  return changed({ ...match, seats, game, hostId });
};

const start = (match: Match, { now, seed }: Actor): Outcome => {
  if (match.seats.length < MIN_SEATS) return Result.fail("too-few-players");
  const players = match.seats.map(({ id, name, vehicle, userId }) => ({
    id,
    name,
    vehicle,
    bot: userId === null,
  }));
  const { game, events } = createGame(match.settings, players, seed, now);
  return changed({ ...match, game }, events);
};

const addBot = (match: Match, { newId }: Actor): Outcome => {
  const name =
    BOT_NAMES.find((candidate) => match.seats.every((seat) => seat.name !== candidate)) ??
    BOT_NAMES[0];
  return takeSeat(match, newId, name, null);
};

const runLobby = (match: Match, seat: Seat, command: Command, actor: Actor): Outcome => {
  if (match.game) return Result.fail("match-started");
  if (command._tag === "ChooseVehicle") {
    const taken = match.seats.some(
      (other) => other.id !== seat.id && other.vehicle === command.vehicle,
    );
    if (taken) return Result.fail("vehicle-taken");
    const seats = match.seats.map((other) =>
      other.id === seat.id ? { ...other, vehicle: command.vehicle } : other,
    );
    return changed({ ...match, seats });
  }
  if (match.hostId !== actor.user.id) return Result.fail("not-host");
  switch (command._tag) {
    case "Configure":
      return changed({ ...match, settings: command.settings });
    case "AddBot":
      return addBot(match, actor);
    case "RemoveSeat":
      return command.seat === seat.id
        ? Result.fail("not-host")
        : changed({ ...match, seats: match.seats.filter((other) => other.id !== command.seat) });
    case "Start":
      return start(match, actor);
    default:
      return Result.fail("match-started");
  }
};

const runGame = (match: Match, seat: Seat, command: Command, { user, now }: Actor): Outcome => {
  const { game } = match;
  if (!game) return Result.fail("wrong-phase");
  switch (command._tag) {
    case "Act": {
      const outcome = applyAction(game, seat.id, command.action, now);
      return "error" in outcome
        ? Result.fail(outcome.error)
        : changed({ ...match, game: outcome.game }, outcome.events);
    }
    case "Pause":
      return changed({ ...match, game: pauseGame(game, now) });
    case "Resume":
      return changed({ ...match, game: resumeGame(game, now) });
    case "SetAutopilot":
      return command.seat === seat.id || match.hostId === user.id
        ? changed({ ...match, game: setAutopilot(game, command.seat, command.on) })
        : Result.fail("not-host");
    default:
      return Result.fail("match-started");
  }
};

const returnToLobby = (match: Match, { user }: Actor): Outcome => {
  if (!match.game) return changed(match);
  if (match.game.phase._tag !== "Over") return Result.fail("wrong-phase");
  const winner = match.game.phase.standings[0]?.player;
  const seats = match.seats.map((seat) =>
    seat.id === winner ? { ...seat, wins: seat.wins + 1 } : seat,
  );
  return changed({ ...match, seats, hostId: user.id, game: null });
};

export const run = (match: Match, command: Command, actor: Actor): Outcome => {
  const seat = seatOf(match, actor.user.id);
  if (!seat) return Result.fail("not-in-match");
  switch (command._tag) {
    case "Act":
    case "Pause":
    case "Resume":
    case "SetAutopilot":
      return runGame(match, seat, command, actor);
    case "ReturnToLobby":
      return returnToLobby(match, actor);
    default:
      return runLobby(match, seat, command, actor);
  }
};

const seatViews = (match: Match, online: ReadonlySet<PlayerId>): ReadonlyArray<SeatView> =>
  match.seats.map(({ id, name, vehicle, userId, wins }) => ({
    id,
    name,
    vehicle,
    wins,
    bot: userId === null,
    host: userId === match.hostId,
    online: userId === null || online.has(id),
  }));

export const viewOf = (
  match: Match,
  viewer: UserId | null,
  online: ReadonlySet<PlayerId>,
): MatchView => {
  const me = seatOf(match, viewer)?.id ?? null;
  return {
    code: match.code,
    status: statusOf(match),
    settings: match.settings,
    seats: seatViews(match, online),
    me,
    isHost: match.hostId === viewer,
    game: match.game && viewFor(match.game, me),
  };
};

export const summaryOf = (match: Match, viewer: UserId | null): MatchSummary => ({
  code: match.code,
  status: statusOf(match),
  settings: match.settings,
  seats: seatViews(match, new Set()),
  me: seatOf(match, viewer)?.id ?? null,
  isHost: match.hostId === viewer,
  round: match.game?.round ?? 0,
  winner:
    match.game?.phase._tag === "Over" ? (match.game.phase.standings[0]?.player ?? null) : null,
  updatedAt: match.updatedAt,
});
