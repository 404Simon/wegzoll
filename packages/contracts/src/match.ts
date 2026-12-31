import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import { Action, Game, GameEvent, PlayerId, RuleError, Settings, Vehicle } from "./game.ts";

export const UserId = Schema.String.pipe(Schema.brand("UserId"));
export type UserId = typeof UserId.Type;

export const MatchCode = Schema.String.check(Schema.isPattern(/^[2-9A-HJKMNP-Z]{8}$/)).pipe(
  Schema.brand("MatchCode"),
);
export type MatchCode = typeof MatchCode.Type;

export const MatchStatus = Schema.Literals(["lobby", "running", "paused", "finished"]);
export type MatchStatus = typeof MatchStatus.Type;

export const Seat = Schema.Struct({
  id: PlayerId,
  name: Schema.String,
  vehicle: Vehicle,
  userId: Schema.NullOr(UserId),
  wins: Schema.Int.pipe(Schema.withDecodingDefaultKey(Effect.succeed(0))),
});
export type Seat = typeof Seat.Type;

export const SeatView = Schema.Struct({
  id: PlayerId,
  name: Schema.String,
  vehicle: Vehicle,
  bot: Schema.Boolean,
  host: Schema.Boolean,
  online: Schema.Boolean,
  wins: Schema.Int,
});
export type SeatView = typeof SeatView.Type;

export const MatchView = Schema.Struct({
  code: MatchCode,
  status: MatchStatus,
  settings: Settings,
  seats: Schema.Array(SeatView),
  me: Schema.NullOr(PlayerId),
  isHost: Schema.Boolean,
  game: Schema.NullOr(Game),
});
export type MatchView = typeof MatchView.Type;

export const MatchUpdate = Schema.Struct({
  view: MatchView,
  events: Schema.Array(GameEvent),
  serverNow: Schema.Int,
});
export type MatchUpdate = typeof MatchUpdate.Type;

export const MatchSummary = Schema.Struct({
  code: MatchCode,
  status: MatchStatus,
  settings: Settings,
  seats: Schema.Array(SeatView),
  me: Schema.NullOr(PlayerId),
  isHost: Schema.Boolean,
  round: Schema.Int,
  winner: Schema.NullOr(PlayerId),
  updatedAt: Schema.Int,
});
export type MatchSummary = typeof MatchSummary.Type;

export const Command = Schema.Union([
  Schema.TaggedStruct("Act", { action: Action }),
  Schema.TaggedStruct("ChooseVehicle", { vehicle: Vehicle }),
  Schema.TaggedStruct("Configure", { settings: Settings }),
  Schema.TaggedStruct("AddBot", {}),
  Schema.TaggedStruct("RemoveSeat", { seat: PlayerId }),
  Schema.TaggedStruct("Start", {}),
  Schema.TaggedStruct("ReturnToLobby", {}),
  Schema.TaggedStruct("Pause", {}),
  Schema.TaggedStruct("Resume", {}),
  Schema.TaggedStruct("SetAutopilot", { seat: PlayerId, on: Schema.Boolean }),
]);
export type Command = typeof Command.Type;

export const MatchErrorCode = Schema.Union([
  RuleError,
  Schema.Literals([
    "not-signed-in",
    "match-not-found",
    "match-full",
    "match-started",
    "not-host",
    "not-in-match",
    "vehicle-taken",
    "too-few-players",
  ]),
]);
export type MatchErrorCode = typeof MatchErrorCode.Type;

export class MatchError extends Schema.TaggedError<MatchError, { readonly brand: unique symbol }>()(
  "MatchError",
  {
    code: MatchErrorCode,
  },
) {}
