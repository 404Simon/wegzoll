import * as Schema from "effect/Schema";
import * as Rpc from "effect/rpc/Rpc";
import * as RpcGroup from "effect/rpc/RpcGroup";
import { Settings } from "./game.ts";
import { Command, MatchCode, MatchError, MatchSummary, MatchUpdate } from "./match.ts";

export const WegzollRpcs = RpcGroup.make(
  Rpc.make("ListMatches", { success: Schema.Array(MatchSummary), error: MatchError }),
  Rpc.make("CreateMatch", {
    payload: { settings: Settings },
    success: MatchCode,
    error: MatchError,
  }),
  Rpc.make("PreviewMatch", {
    payload: { code: MatchCode },
    success: MatchSummary,
    error: MatchError,
  }),
  Rpc.make("JoinMatch", { payload: { code: MatchCode }, error: MatchError }),
  Rpc.make("LeaveMatch", { payload: { code: MatchCode }, error: MatchError }),
  Rpc.make("SendCommand", {
    payload: { code: MatchCode, command: Command },
    error: MatchError,
  }),
  Rpc.make("WatchMatch", {
    payload: { code: MatchCode },
    success: MatchUpdate,
    error: MatchError,
    stream: true,
  }),
  Rpc.make("CreatePairing", { success: Schema.String, error: MatchError }),
);
