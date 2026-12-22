import { AuthErrorCode, type Credentials, type User, UserId } from "@wegzoll/contracts";
import { and, eq, gt, lte } from "drizzle-orm";
import { Clock, Context, Duration, Effect, Layer, Option, Schema } from "effect";
import { Digest, Password, SecureRandom } from "effect/crypto";
import { Base64Url } from "effect/encoding";
import { RateLimiter } from "effect/persistence";
import { Database } from "../db/database.ts";
import { pairings, sessions, users } from "../db/schema.ts";

export const SESSION_LIFETIME = Duration.days(90);
const PAIRING_LIFETIME = Duration.minutes(10);
const TOKEN_BYTES = 32;
const LOGIN_WINDOW = Duration.minutes(5);
const LOGIN_ATTEMPTS = 10;

export class AuthError extends Schema.TaggedError<AuthError, { readonly brand: unique symbol }>()(
  "AuthError",
  { code: AuthErrorCode },
) {}

export interface SignedIn {
  readonly user: User;
  readonly token: string;
}

const keyOf = (username: string): string => username.normalize("NFKC").toLowerCase();

const make = Effect.gen(function* () {
  const db = yield* Database;
  const passwords = yield* Password.Password;
  const random = yield* SecureRandom.SecureRandom;
  const digest = yield* Digest.Digest;
  const limiter = yield* RateLimiter.RateLimiter;
  const decoyHash = yield* passwords.hash("a password nobody uses");

  const hashToken = (token: string) =>
    digest.digestHex(Digest.sha256, new TextEncoder().encode(token));

  const issue = Effect.fnUntraced(function* (
    table: typeof sessions | typeof pairings,
    userId: UserId,
    lifetime: Duration.Duration,
  ) {
    const token = Base64Url.encode(yield* random.randomBytes(TOKEN_BYTES));
    const now = yield* Clock.currentTimeMillis;
    yield* db.delete(table).where(lte(table.expiresAt, now));
    yield* db.insert(table).values({
      tokenHash: yield* hashToken(token),
      userId,
      expiresAt: now + Duration.toMillis(lifetime),
    });
    return token;
  }, Effect.orDie);

  const signIn = (user: User) =>
    issue(sessions, user.id, SESSION_LIFETIME).pipe(
      Effect.map((token): SignedIn => ({ user, token })),
    );

  const throttle = (key: string) =>
    limiter
      .consume({ key, window: LOGIN_WINDOW, limit: LOGIN_ATTEMPTS, onExceeded: "fail" })
      .pipe(Effect.mapError(() => new AuthError({ code: "too-many-attempts" })));

  const register = Effect.fn("Accounts.register")(function* (credentials: Credentials) {
    const { username } = credentials;
    const passwordHash = yield* passwords
      .hash(credentials.password.normalize("NFKC"))
      .pipe(Effect.orDie);
    const user: User = { id: UserId.make(yield* random.uuidV7()), username };
    const [created] = yield* db
      .insert(users)
      .values({
        ...user,
        usernameKey: keyOf(username),
        passwordHash,
        createdAt: yield* Clock.currentTimeMillis,
      })
      .onConflictDoNothing()
      .returning({ id: users.id })
      .pipe(Effect.orDie);
    if (!created) return yield* new AuthError({ code: "username-taken" });
    return yield* signIn(user);
  });

  const login = Effect.fn("Accounts.login")(function* (credentials: Credentials) {
    const usernameKey = keyOf(credentials.username);
    yield* throttle(`login:${usernameKey}`);
    const [found] = yield* db
      .select()
      .from(users)
      .where(eq(users.usernameKey, usernameKey))
      .pipe(Effect.orDie);
    const matches = yield* passwords
      .verify(credentials.password.normalize("NFKC"), found?.passwordHash ?? decoyHash)
      .pipe(Effect.orDie);
    if (!found || !matches) return yield* new AuthError({ code: "wrong-credentials" });
    return yield* signIn({ id: found.id, username: found.username });
  });

  const userOf = Effect.fn("Accounts.userOf")(function* (token: string) {
    const [found] = yield* db
      .select({ id: users.id, username: users.username })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(
        and(
          eq(sessions.tokenHash, yield* hashToken(token)),
          gt(sessions.expiresAt, yield* Clock.currentTimeMillis),
        ),
      )
      .pipe(Effect.orDie);
    return Option.fromUndefinedOr(found);
  });

  const logout = Effect.fn("Accounts.logout")(function* (token: string) {
    yield* db
      .delete(sessions)
      .where(eq(sessions.tokenHash, yield* hashToken(token)))
      .pipe(Effect.orDie);
  });

  const createPairing = (userId: UserId) => issue(pairings, userId, PAIRING_LIFETIME);

  const redeemPairing = Effect.fn("Accounts.redeemPairing")(function* (token: string) {
    const [pairing] = yield* db
      .delete(pairings)
      .where(eq(pairings.tokenHash, yield* hashToken(token)))
      .returning()
      .pipe(Effect.orDie);
    const now = yield* Clock.currentTimeMillis;
    if (!pairing || pairing.expiresAt <= now) {
      return yield* new AuthError({ code: "pairing-expired" });
    }
    const [user] = yield* db
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(eq(users.id, pairing.userId))
      .pipe(Effect.orDie);
    if (!user) return yield* new AuthError({ code: "pairing-expired" });
    return yield* signIn(user);
  });

  return { register, login, userOf, logout, createPairing, redeemPairing };
});

export class Accounts extends Context.Service<Accounts, Effect.Success<typeof make>>()(
  "wegzoll/Accounts",
) {
  static readonly layer = Layer.effect(Accounts, make);
}
