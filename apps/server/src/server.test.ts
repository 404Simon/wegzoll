import { NodeHttpServer, NodeServices, NodeSocket } from "@effect/platform-node";
import { assert, describe, layer } from "@effect/vitest";
import {
  type Command,
  Credentials,
  MatchCode,
  type MatchUpdate,
  Session,
  type Settings,
  WegzollRpcs,
} from "@wegzoll/contracts";
import { Effect, Layer, Schema, Stream } from "effect";
import {
  Cookies,
  HttpClient,
  HttpClientRequest,
  type HttpClientResponse,
  HttpRouter,
  HttpServer,
} from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { eq } from "drizzle-orm";
import { Database } from "./db/database.ts";
import { matches } from "./db/schema.ts";
import { ApiLive, ServicesLive } from "./server.ts";

const TestServer = HttpRouter.serve(ApiLive, { disableLogger: true, disableListenLog: true }).pipe(
  Layer.provide(ServicesLive),
  Layer.provideMerge(Database.layerAt(":memory:")),
  Layer.provideMerge(NodeHttpServer.layerTest),
  Layer.provideMerge(NodeServices.layer),
);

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

const PASSWORD = "correct horse battery";

const cookieFrom = (response: HttpClientResponse.HttpClientResponse) =>
  Cookies.toCookieHeader(response.cookies);

const post = Effect.fnUntraced(function* (path: string, body: unknown, cookie = "") {
  const client = yield* HttpClient.HttpClient;
  const request = yield* HttpClientRequest.post(path).pipe(
    HttpClientRequest.setHeader("cookie", cookie),
    HttpClientRequest.bodyJson(body),
  );
  return yield* client.execute(request);
});

const register = (username: string) =>
  Effect.map(post("/api/register", { username, password: PASSWORD }), cookieFrom);

const session = Effect.fnUntraced(function* (cookie: string) {
  const client = yield* HttpClient.HttpClient;
  const response = yield* client.execute(
    HttpClientRequest.get("/api/session").pipe(HttpClientRequest.setHeader("cookie", cookie)),
  );
  return yield* Schema.decodeUnknownEffect(Session)(yield* response.json);
});

const connect = Effect.fnUntraced(function* (cookie: string) {
  const { address } = yield* HttpServer.HttpServer;
  if (address._tag === "UnixPathAddress") return yield* Effect.die("Expected a TCP server");
  const protocol = RpcClient.layerProtocolSocket().pipe(
    Layer.provide(
      NodeSocket.layerWebSocket(`ws://127.0.0.1:${address.port}/api/rpc`, {
        headers: { cookie },
      }),
    ),
    Layer.provide(RpcSerialization.layerJson),
  );
  const context = yield* Layer.build(protocol);
  return yield* RpcClient.make(WegzollRpcs).pipe(Effect.provide(context));
});

const send =
  (client: Effect.Success<ReturnType<typeof connect>>, code: MatchCode) => (command: Command) =>
    client.SendCommand({ code, command });

const firstOf = <E>(updates: Stream.Stream<MatchUpdate, E>) =>
  updates.pipe(Stream.take(1), Stream.runHead, Effect.flatMap(Effect.fromOption));

const saveFinishedCopy = Effect.fnUntraced(function* (code: MatchCode, copy: MatchCode) {
  const db = yield* Database;
  const [row] = yield* db.select().from(matches).where(eq(matches.code, code));
  if (!row?.game) return yield* Effect.die("The match has not started");
  const standings = row.seats.map(({ id }) => ({ player: id, worth: 0 }));
  const game = { ...row.game, phase: { _tag: "Over" as const, standings } };
  yield* db.insert(matches).values({ ...row, code: copy, status: "finished", game });
});

layer(TestServer)("accounts", (it) => {
  it.effect("registers, recognises and signs out a user", () =>
    Effect.gen(function* () {
      const cookie = yield* register("Simone");
      assert.strictEqual((yield* session(cookie)).user?.username, "Simone");
      yield* post("/api/logout", {}, cookie);
      assert.isNull((yield* session(cookie)).user);
    }),
  );

  it.effect("rejects a taken name regardless of case", () =>
    Effect.gen(function* () {
      yield* register("Taken");
      const again = yield* post("/api/register", { username: "tAKEN", password: PASSWORD });
      assert.strictEqual(again.status, 409);
    }),
  );

  it.effect("rejects wrong passwords and throttles repeated attempts", () =>
    Effect.gen(function* () {
      yield* register("Guarded");
      const attempt = post("/api/login", { username: "Guarded", password: "not the password" });
      assert.strictEqual((yield* attempt).status, 401);
      yield* Effect.replicateEffect(attempt, 9);
      assert.strictEqual((yield* attempt).status, 429);
    }),
  );

  it.effect("rejects malformed credentials", () =>
    Effect.gen(function* () {
      assert.isFalse(Schema.is(Credentials)({ username: "a b", password: PASSWORD }));
      const response = yield* post("/api/register", { username: "x", password: "short" });
      assert.strictEqual(response.status, 400);
    }),
  );
});

layer(TestServer, { excludeTestServices: true })("matches", (it) => {
  describe("over the socket", () => {
    it.effect("pairs a phone with a code that works once", () =>
      Effect.gen(function* () {
        const client = yield* connect(yield* register("Desktop"));
        const token = yield* client.CreatePairing();
        const phone = yield* post("/api/pair", { token });
        assert.strictEqual((yield* session(cookieFrom(phone))).user?.username, "Desktop");
        assert.strictEqual((yield* post("/api/pair", { token })).status, 410);
      }),
    );

    it.effect("lets a second player join by code and start is up to the host", () =>
      Effect.gen(function* () {
        const host = yield* connect(yield* register("Host"));
        const guest = yield* connect(yield* register("Guest"));
        const code = yield* host.CreateMatch({ settings: SETTINGS });
        yield* guest.JoinMatch({ code });
        const refusal = yield* Effect.flip(send(guest, code)({ _tag: "Start" }));
        assert.strictEqual(refusal._tag === "MatchError" ? refusal.code : null, "not-host");
        yield* send(host, code)({ _tag: "Start" });
        const { view } = yield* firstOf(guest.WatchMatch({ code }));
        assert.strictEqual(view.status, "running");
        assert.strictEqual(view.seats.length, 2);
        assert.isNull(view.game?.secrets);
        assert.deepStrictEqual(
          (yield* guest.ListMatches()).map((match) => match.code),
          [code],
        );
      }),
    );

    it.effect("shows a player online who was already watching before joining", () =>
      Effect.gen(function* () {
        const host = yield* connect(yield* register("Hostess"));
        const guest = yield* connect(yield* register("Lurker"));
        const code = yield* host.CreateMatch({ settings: SETTINGS });
        yield* Effect.forkScoped(Stream.runDrain(guest.WatchMatch({ code })));
        yield* guest.JoinMatch({ code });
        const { view } = yield* host.WatchMatch({ code }).pipe(
          Stream.filter(({ view }) =>
            view.seats.some((seat) => seat.name === "Lurker" && seat.online),
          ),
          firstOf,
        );
        assert.lengthOf(view.seats, 2);
      }),
    );

    it.effect("shows spectators the table but not a seat", () =>
      Effect.gen(function* () {
        const host = yield* connect(yield* register("Caster"));
        const code = yield* host.CreateMatch({ settings: SETTINGS });
        const spectator = yield* connect("");
        const { view } = yield* firstOf(spectator.WatchMatch({ code }));
        assert.isNull(view.me);
        const refusal = yield* Effect.flip(spectator.JoinMatch({ code }));
        assert.strictEqual(refusal._tag === "MatchError" ? refusal.code : null, "not-signed-in");
      }),
    );

    it.effect("reports an unknown match", () =>
      Effect.gen(function* () {
        const client = yield* connect("");
        const code = MatchCode.make("ZZZZ2222");
        const refusal = yield* Effect.flip(Stream.runDrain(client.WatchMatch({ code })));
        assert.strictEqual(refusal._tag === "MatchError" ? refusal.code : null, "match-not-found");
      }),
    );

    it.effect("streams a bot's moves to a watching player", () =>
      Effect.gen(function* () {
        const host = yield* connect(yield* register("Botfan"));
        const code = yield* host.CreateMatch({ settings: SETTINGS });
        yield* send(host, code)({ _tag: "AddBot" });
        yield* send(host, code)({ _tag: "Start" });
        const { view } = yield* firstOf(host.WatchMatch({ code }));
        const { me } = view;
        if (!me) return yield* Effect.die("The host has no seat");
        yield* send(host, code)({ _tag: "SetAutopilot", seat: me, on: true });
        const rolls = yield* host.WatchMatch({ code }).pipe(
          Stream.filter(({ events }) => events.some((event) => event._tag === "Rolled")),
          Stream.take(1),
          Stream.runCollect,
        );
        assert.lengthOf(rolls, 1);
      }),
    );

    it.effect("keeps the match moving when a watcher stops reading", () =>
      Effect.gen(function* () {
        const host = yield* connect(yield* register("Mover"));
        const code = yield* host.CreateMatch({ settings: SETTINGS });
        const stuck = yield* connect("");
        yield* Effect.forkScoped(Stream.runForEach(stuck.WatchMatch({ code }), () => Effect.never));
        yield* Effect.forEach(Array.from({ length: 300 }), (_, index) =>
          send(
            host,
            code,
          )({
            _tag: "ChooseVehicle",
            vehicle: index % 2 === 0 ? "taxi" : "cab",
          }),
        ).pipe(Effect.timeout("20 seconds"));
        const { view } = yield* firstOf(host.WatchMatch({ code }));
        assert.strictEqual(view.seats[0]?.vehicle, "cab");
      }),
    );

    it.effect("takes the same players back to the lobby for another match", () =>
      Effect.gen(function* () {
        const host = yield* connect(yield* register("Winner"));
        const guest = yield* connect(yield* register("Loser"));
        const running = yield* host.CreateMatch({ settings: SETTINGS });
        yield* guest.JoinMatch({ code: running });
        yield* send(host, running)({ _tag: "AddBot" });
        yield* send(host, running)({ _tag: "Start" });
        const refusal = yield* Effect.flip(send(host, running)({ _tag: "ReturnToLobby" }));
        assert.strictEqual(refusal._tag === "MatchError" ? refusal.code : null, "wrong-phase");

        const code = MatchCode.make("FNSHED22");
        yield* saveFinishedCopy(running, code);
        yield* send(guest, code)({ _tag: "ReturnToLobby" });
        yield* send(host, code)({ _tag: "ReturnToLobby" });
        const lobby = (yield* firstOf(guest.WatchMatch({ code }))).view;
        assert.strictEqual(lobby.status, "lobby");
        assert.isTrue(lobby.isHost);
        assert.deepStrictEqual(
          lobby.seats.map(({ name, bot, wins }) => ({ name, bot, wins })),
          [
            { name: "Winner", bot: false, wins: 1 },
            { name: "Loser", bot: false, wins: 0 },
            { name: "Greta", bot: true, wins: 0 },
          ],
        );
        yield* send(guest, code)({ _tag: "Start" });
        assert.strictEqual((yield* firstOf(host.WatchMatch({ code }))).view.status, "running");
      }),
    );

    it.effect("hands a leaver's seat to a bot and closes an empty match", () =>
      Effect.gen(function* () {
        const host = yield* connect(yield* register("Leaver"));
        const guest = yield* connect(yield* register("Stayer"));
        const code = yield* host.CreateMatch({ settings: SETTINGS });
        yield* guest.JoinMatch({ code });
        yield* send(host, code)({ _tag: "Start" });
        yield* host.LeaveMatch({ code });
        const { view } = yield* firstOf(guest.WatchMatch({ code }));
        assert.isTrue(view.isHost);
        assert.lengthOf(
          view.seats.filter((seat) => seat.bot),
          1,
        );
        yield* guest.LeaveMatch({ code });
        assert.lengthOf(yield* guest.ListMatches(), 0);
      }),
    );
  });
});
