import {
  type Command,
  MatchCode,
  type MatchError,
  type Settings,
  type User,
  type UserId,
} from "@wegzoll/contracts";
import { Clock, Context, Effect, Layer, RcMap, Result, Stream } from "effect";
import { SecureRandom } from "effect/crypto";
import { type Actor, join, leave, type Match, run, summaryOf } from "./match.ts";
import { makeRoom, type Room } from "./room.ts";
import { MatchStore } from "./store.ts";

const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CODE_LENGTH = 8;
const SEED_LIMIT = 2 ** 31;

const make = Effect.gen(function* () {
  const store = yield* MatchStore;
  const random = yield* SecureRandom.SecureRandom;
  const rooms = yield* RcMap.make({ lookup: makeRoom, idleTimeToLive: "1 minute" });

  const withRoom = <A, E>(
    code: MatchCode,
    use: (room: Room) => Effect.Effect<A, E>,
  ): Effect.Effect<A, E | MatchError> => Effect.scoped(Effect.flatMap(RcMap.get(rooms, code), use));

  const actorFor = Effect.fnUntraced(function* (user: User) {
    return {
      user,
      now: yield* Clock.currentTimeMillis,
      newId: yield* random.uuidV4(),
      seed: yield* random.intBetween(0, SEED_LIMIT, { halfOpen: true }),
    } satisfies Actor;
  });

  const newCode = Effect.map(
    Effect.replicateEffect(
      random.intBetween(0, CODE_ALPHABET.length, { halfOpen: true }),
      CODE_LENGTH,
    ),
    (indices) => MatchCode.make(indices.map((index) => CODE_ALPHABET.charAt(index)).join("")),
  );

  const create = Effect.fn("Matches.create")(function* (user: User, settings: Settings) {
    const actor = yield* actorFor(user);
    const empty: Match = {
      code: yield* newCode,
      hostId: user.id,
      settings,
      seats: [],
      game: null,
      updatedAt: actor.now,
    };
    const { match } = Result.getOrThrow(join(empty, actor));
    yield* store.save(match);
    yield* store.savePlayers(match);
    return match.code;
  });

  const list = Effect.fn("Matches.list")(function* (user: User) {
    const found = yield* store.listFor(user.id);
    return found.map((match) => summaryOf(match, user.id));
  });

  const preview = (code: MatchCode, viewer: UserId | null) =>
    withRoom(code, (room) => Effect.map(room.read, (match) => summaryOf(match, viewer)));

  const joinMatch = Effect.fn("Matches.join")(function* (code: MatchCode, user: User) {
    const actor = yield* actorFor(user);
    yield* withRoom(code, (room) => room.update((match) => join(match, actor)));
  });

  const leaveMatch = Effect.fn("Matches.leave")(function* (code: MatchCode, user: User) {
    yield* withRoom(code, (room) => room.update((match) => leave(match, user.id)));
  });

  const command = Effect.fn("Matches.command")(function* (
    code: MatchCode,
    user: User,
    input: Command,
  ) {
    const actor = yield* actorFor(user);
    yield* withRoom(code, (room) => room.update((match) => run(match, input, actor)));
  });

  const watch = (code: MatchCode, viewer: UserId | null) =>
    Stream.unwrap(Effect.map(RcMap.get(rooms, code), (room) => room.watch(viewer)));

  return { create, list, preview, join: joinMatch, leave: leaveMatch, command, watch };
});

export class Matches extends Context.Service<Matches, Effect.Success<typeof make>>()(
  "wegzoll/Matches",
) {
  static readonly layer = Layer.effect(Matches, make);
}
