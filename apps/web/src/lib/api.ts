import {
  type Command,
  type MatchCode,
  type MatchError,
  type MatchErrorCode,
  type MatchUpdate,
  WegzollRpcs,
} from "@wegzoll/contracts";
import type { Result } from "effect";
import { Context, Effect, Fiber, Layer, ManagedRuntime, Stream } from "effect";
import { RpcClient, type RpcClientError, RpcSerialization } from "effect/rpc";
import { Socket } from "effect/socket";

export type Problem = MatchErrorCode | "offline";
export type Reply<A> = Result.Result<A, Problem>;

const connect = RpcClient.make(WegzollRpcs);

class Api extends Context.Service<Api, Effect.Success<typeof connect>>()("wegzoll/Api") {
  static readonly layer = Layer.effect(Api, connect).pipe(
    Layer.provide(RpcClient.layerProtocolSocket({ retryTransientErrors: true })),
    Layer.provide(
      Socket.layerWebSocket(Effect.sync(() => `${location.origin.replace(/^http/, "ws")}/api/rpc`)),
    ),
    Layer.provide(Socket.layerWebSocketConstructorGlobal),
    Layer.provide(RpcSerialization.layerJson),
  );
}

let runtime = ManagedRuntime.make(Api.layer);

export const reconnect = async (): Promise<void> => {
  const previous = runtime;
  runtime = ManagedRuntime.make(Api.layer);
  await previous.dispose();
};

const problemOf = (error: MatchError | RpcClientError.RpcClientError): Problem =>
  error._tag === "MatchError" ? error.code : "offline";

export const call = <A>(
  use: (api: Api["Service"]) => Effect.Effect<A, MatchError | RpcClientError.RpcClientError>,
): Promise<Reply<A>> =>
  runtime.runPromise(Effect.flatMap(Api, use).pipe(Effect.mapError(problemOf), Effect.result));

export const sendCommand = (code: MatchCode, command: Command): Promise<Reply<void>> =>
  call((api) => api.SendCommand({ code, command }));

export interface WatchHandlers {
  readonly onUpdate: (update: MatchUpdate) => void;
  readonly onLost: () => void;
  readonly onClosed: () => void;
}

export const watchMatch = (code: MatchCode, handlers: WatchHandlers): (() => void) => {
  const watchOnce = Effect.flatMap(Api, (api) =>
    Stream.runForEach(api.WatchMatch({ code }), (update) =>
      Effect.sync(() => handlers.onUpdate(update)),
    ),
  );
  const keepWatching: Effect.Effect<void, never, Api> = watchOnce.pipe(
    Effect.andThen(Effect.sync(handlers.onClosed)),
    Effect.catchTags({
      MatchError: () => Effect.sync(handlers.onClosed),
      RpcClientError: () =>
        Effect.sync(handlers.onLost).pipe(
          Effect.andThen(Effect.sleep("1 second")),
          Effect.andThen(Effect.suspend(() => keepWatching)),
        ),
    }),
  );
  const fiber = runtime.runFork(keepWatching);
  return () => {
    Effect.runFork(Fiber.interrupt(fiber));
  };
};
