import { type MatchCode, Game, Seat, Settings, UserId } from "@wegzoll/contracts";
import { desc, eq } from "drizzle-orm";
import { Context, Effect, Layer, Option, Schema } from "effect";
import { Database } from "../db/database.ts";
import { matches, matchPlayers } from "../db/schema.ts";
import { type Match, statusOf } from "./match.ts";

const RECENT_MATCHES = 30;

const StoredMatch = Schema.Struct({
  hostId: UserId,
  settings: Settings,
  seats: Schema.Array(Seat),
  game: Schema.NullOr(Game),
  updatedAt: Schema.Int,
});

const decodeStored = Schema.decodeUnknownEffect(StoredMatch);

const make = Effect.gen(function* () {
  const db = yield* Database;

  const parse = (row: typeof matches.$inferSelect) =>
    decodeStored(row).pipe(Effect.map((stored): Match => ({ code: row.code, ...stored })));

  const load = Effect.fn("MatchStore.load")(function* (code: MatchCode) {
    const [row] = yield* db.select().from(matches).where(eq(matches.code, code));
    return row ? Option.some(yield* parse(row)) : Option.none<Match>();
  }, Effect.orDie);

  const listFor = Effect.fn("MatchStore.listFor")(function* (userId: UserId) {
    const rows = yield* db
      .select({ match: matches })
      .from(matchPlayers)
      .innerJoin(matches, eq(matches.code, matchPlayers.code))
      .where(eq(matchPlayers.userId, userId))
      .orderBy(desc(matches.updatedAt))
      .limit(RECENT_MATCHES);
    return yield* Effect.forEach(rows, (row) => parse(row.match));
  }, Effect.orDie);

  const save = Effect.fn("MatchStore.save")(function* (match: Match) {
    const { code, ...fields } = match;
    const row = { ...fields, status: statusOf(match) };
    yield* db
      .insert(matches)
      .values({ code, ...row })
      .onConflictDoUpdate({ target: matches.code, set: row });
  }, Effect.orDie);

  const savePlayers = Effect.fn("MatchStore.savePlayers")(function* (match: Match) {
    const players = match.seats.flatMap((seat) =>
      seat.userId === null ? [] : [{ code: match.code, userId: seat.userId }],
    );
    yield* db.delete(matchPlayers).where(eq(matchPlayers.code, match.code));
    if (players.length > 0) yield* db.insert(matchPlayers).values(players);
  }, Effect.orDie);

  const remove = Effect.fn("MatchStore.remove")(function* (code: MatchCode) {
    yield* db.delete(matches).where(eq(matches.code, code));
  }, Effect.orDie);

  return { load, listFor, save, savePlayers, remove };
});

export class MatchStore extends Context.Service<MatchStore, Effect.Success<typeof make>>()(
  "wegzoll/MatchStore",
) {
  static readonly layer = Layer.effect(MatchStore, make);
}
