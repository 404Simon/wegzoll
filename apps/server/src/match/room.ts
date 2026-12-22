import {
  type GameEvent,
  type MatchCode,
  MatchError,
  type MatchErrorCode,
  type MatchUpdate,
  type PlayerId,
  type UserId,
} from "@wegzoll/contracts";
import {
  applyAction,
  applyTimeout,
  type BotMove,
  eventsDuration,
  eventsFor,
  nextBotMove,
  pauseGame,
} from "@wegzoll/game";
import { Clock, Duration, Effect, Option, PubSub, Queue, Result, Semaphore, Stream } from "effect";
import { type Change, type Match, seatOf, statusOf, viewOf } from "./match.ts";
import { MatchStore } from "./store.ts";

const BOT_THINKING_MS = 900;
const ABANDONED_AFTER_MS = 20_000;
const SUBSCRIBER_BUFFER = 256;

interface Broadcast {
  readonly match: Match;
  readonly events: ReadonlyArray<GameEvent>;
  readonly online: ReadonlySet<PlayerId>;
  readonly at: number;
}

type Wake =
  | { readonly _tag: "Bot"; readonly at: number; readonly move: BotMove }
  | { readonly _tag: "Deadline"; readonly at: number }
  | { readonly _tag: "Abandoned"; readonly at: number };

const samePlayers = (before: Match, after: Match): boolean =>
  before.seats.length === after.seats.length &&
  before.seats.every((seat, index) => seat.userId === after.seats[index]?.userId);

export const makeRoom = Effect.fnUntraced(function* (code: MatchCode) {
  const store = yield* MatchStore;
  const loaded = yield* store.load(code);
  if (Option.isNone(loaded)) return yield* new MatchError({ code: "match-not-found" });

  const stored = loaded.value;
  let match: Match = {
    ...stored,
    game: stored.game && pauseGame(stored.game, stored.updatedAt),
  };
  let busyUntil = 0;
  let abandonedSince = yield* Clock.currentTimeMillis;
  let isClosed = false;
  const connections = new Map<UserId, number>();

  const lock = yield* Semaphore.make(1);
  const broadcasts = yield* PubSub.bounded<Broadcast>({ capacity: SUBSCRIBER_BUFFER });
  const changes = yield* Queue.sliding<void>(1);

  const onlineSeats = (): ReadonlySet<PlayerId> =>
    new Set(
      match.seats.flatMap(({ id, userId }) =>
        userId !== null && connections.has(userId) ? [id] : [],
      ),
    );

  const snapshot = (events: ReadonlyArray<GameEvent>, at: number): Broadcast => ({
    match,
    events,
    online: onlineSeats(),
    at,
  });

  const publish = Effect.fnUntraced(function* (events: ReadonlyArray<GameEvent>) {
    yield* PubSub.publish(broadcasts, snapshot(events, yield* Clock.currentTimeMillis));
    yield* Queue.offer(changes, undefined);
  });

  const commit = Effect.fnUntraced(function* (change: Change) {
    const now = yield* Clock.currentTimeMillis;
    const before = match;
    match = { ...change.match, updatedAt: now };
    yield* store.save(match);
    if (!samePlayers(before, match)) yield* store.savePlayers(match);
    if (change.events.length > 0) {
      busyUntil = Math.max(now, busyUntil) + eventsDuration(change.events);
    }
    yield* publish(change.events);
  });

  const close = Effect.gen(function* () {
    isClosed = true;
    yield* store.remove(code);
    yield* PubSub.shutdown(broadcasts);
  });

  const update = (
    decide: (match: Match) => Result.Result<Change | null, MatchErrorCode>,
  ): Effect.Effect<void, MatchError> =>
    lock.withPermit(
      Effect.gen(function* () {
        if (isClosed) return yield* new MatchError({ code: "match-not-found" });
        const outcome = decide(match);
        if (Result.isFailure(outcome)) {
          return yield* new MatchError({ code: outcome.failure });
        }
        yield* outcome.success ? commit(outcome.success) : close;
      }),
    );

  const nextWake = (now: number): Wake | undefined => {
    const { game } = match;
    if (!game || statusOf(match) !== "running") return undefined;
    if (onlineSeats().size === 0) {
      return { _tag: "Abandoned", at: abandonedSince + ABANDONED_AFTER_MS };
    }
    const move = nextBotMove(game);
    const bot: Wake | undefined = move && {
      _tag: "Bot",
      at: Math.max(now, busyUntil) + BOT_THINKING_MS,
      move,
    };
    const deadline: Wake | undefined =
      game.deadline === null ? undefined : { _tag: "Deadline", at: game.deadline };
    return bot && deadline ? (bot.at <= deadline.at ? bot : deadline) : (bot ?? deadline);
  };

  const act = (wake: Wake, now: number) =>
    update((current) => {
      const { game } = current;
      if (!game) return Result.succeed({ match: current, events: [] });
      if (wake._tag === "Abandoned") {
        return Result.succeed({ match: { ...current, game: pauseGame(game, now) }, events: [] });
      }
      const outcome =
        wake._tag === "Bot"
          ? applyAction(game, wake.move.player, wake.move.action, now)
          : applyTimeout(game, now);
      return "error" in outcome
        ? Result.fail(outcome.error)
        : Result.succeed({ match: { ...current, game: outcome.game }, events: outcome.events });
    });

  const drive = Effect.gen(function* () {
    const wake = nextWake(yield* Clock.currentTimeMillis);
    if (!wake) return yield* Queue.take(changes);
    const delay = Duration.millis(Math.max(0, wake.at - (yield* Clock.currentTimeMillis)));
    const interrupted = yield* Effect.race(
      Effect.as(Effect.sleep(delay), false),
      Effect.as(Queue.take(changes), true),
    );
    if (interrupted) return;
    yield* act(wake, yield* Clock.currentTimeMillis).pipe(
      Effect.catch((error) => Effect.logWarning("Automatic move rejected", code, error.code)),
    );
  });
  yield* Effect.forkScoped(Effect.forever(drive));

  const connect = Effect.fnUntraced(function* (viewer: UserId) {
    connections.set(viewer, (connections.get(viewer) ?? 0) + 1);
    yield* publish([]);
  });

  const disconnect = Effect.fnUntraced(function* (viewer: UserId) {
    const remaining = (connections.get(viewer) ?? 0) - 1;
    if (remaining > 0) {
      connections.set(viewer, remaining);
      return;
    }
    connections.delete(viewer);
    abandonedSince = yield* Clock.currentTimeMillis;
    yield* publish([]);
  });

  const watch = (viewer: UserId | null): Stream.Stream<MatchUpdate> =>
    Stream.unwrap(
      lock.withPermit(
        Effect.gen(function* () {
          const subscription = yield* PubSub.subscribe(broadcasts);
          const first = snapshot([], yield* Clock.currentTimeMillis);
          if (viewer !== null) {
            yield* Effect.acquireRelease(connect(viewer), () =>
              lock.withPermit(disconnect(viewer)),
            );
          }
          return Stream.concat(Stream.make(first), Stream.fromSubscription(subscription)).pipe(
            Stream.map((broadcast): MatchUpdate => ({
              view: viewOf(broadcast.match, viewer, broadcast.online),
              events: eventsFor(broadcast.events, seatOf(broadcast.match, viewer)?.id ?? null),
              serverNow: broadcast.at,
            })),
          );
        }),
      ),
    );

  return { read: Effect.sync(() => match), update, watch };
});

export type Room = Effect.Success<ReturnType<typeof makeRoom>>;
