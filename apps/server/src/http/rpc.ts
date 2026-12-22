import { MatchError, WegzollRpcs } from "@wegzoll/contracts";
import { Effect, Layer, Option, Stream } from "effect";
import { type Headers, HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { RpcSerialization, RpcServer } from "effect/rpc";
import { Accounts } from "../auth/accounts.ts";
import { Matches } from "../match/matches.ts";
import { viewerFrom } from "./cookies.ts";

const Handlers = WegzollRpcs.toLayer(
  Effect.gen(function* () {
    const accounts = yield* Accounts;
    const matches = yield* Matches;

    const viewer = (headers: Headers.Headers) =>
      viewerFrom(headers).pipe(Effect.provideService(Accounts, accounts));
    const signedIn = (headers: Headers.Headers) =>
      Effect.flatMap(
        viewer(headers),
        Option.match({
          onNone: () => Effect.fail(new MatchError({ code: "not-signed-in" })),
          onSome: Effect.succeed,
        }),
      );
    const viewerId = (headers: Headers.Headers) =>
      Effect.map(viewer(headers), (user) => (Option.isSome(user) ? user.value.id : null));

    return WegzollRpcs.of({
      ListMatches: (_, { headers }) => Effect.flatMap(signedIn(headers), matches.list),
      CreateMatch: ({ settings }, { headers }) =>
        Effect.flatMap(signedIn(headers), (user) => matches.create(user, settings)),
      PreviewMatch: ({ code }, { headers }) =>
        Effect.flatMap(viewerId(headers), (id) => matches.preview(code, id)),
      JoinMatch: ({ code }, { headers }) =>
        Effect.flatMap(signedIn(headers), (user) => matches.join(code, user)),
      LeaveMatch: ({ code }, { headers }) =>
        Effect.flatMap(signedIn(headers), (user) => matches.leave(code, user)),
      SendCommand: ({ code, command }, { headers }) =>
        Effect.flatMap(signedIn(headers), (user) => matches.command(code, user, command)),
      WatchMatch: ({ code }, { headers }) =>
        Stream.unwrap(Effect.map(viewerId(headers), (id) => matches.watch(code, id))),
      CreatePairing: (_, { headers }) =>
        Effect.flatMap(signedIn(headers), (user) => accounts.createPairing(user.id)),
    });
  }),
);

const isSameOrigin = ({ headers }: HttpServerRequest.HttpServerRequest): boolean => {
  const { origin, host } = headers;
  return origin === undefined || (URL.canParse(origin) && new URL(origin).host === host);
};

const SocketRoute = HttpRouter.use(
  Effect.fnUntraced(function* (router) {
    const upgrade = yield* RpcServer.toHttpEffectWebsocket(WegzollRpcs);
    yield* router.add(
      "GET",
      "/api/rpc",
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        if (!isSameOrigin(request)) return HttpServerResponse.empty({ status: 403 });
        return yield* upgrade;
      }),
    );
  }),
);

export const RpcRoutes = SocketRoute.pipe(
  Layer.provide(Handlers),
  Layer.provide(RpcSerialization.layerJson),
);
