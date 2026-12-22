import * as Schema from "effect/Schema";
import { UserId } from "./match.ts";

export const Username = Schema.String.check(Schema.isPattern(/^[\p{L}\p{N}_-]{3,20}$/u));

export const Credentials = Schema.Struct({
  username: Username,
  password: Schema.String.check(Schema.isBetweenLength(8, 200)),
});
export type Credentials = typeof Credentials.Type;

export const PairingToken = Schema.Struct({ token: Schema.String });

export const User = Schema.Struct({ id: UserId, username: Schema.String });
export type User = typeof User.Type;

export const AuthErrorCode = Schema.Literals([
  "invalid-input",
  "username-taken",
  "wrong-credentials",
  "too-many-attempts",
  "pairing-expired",
  "not-signed-in",
]);
export type AuthErrorCode = typeof AuthErrorCode.Type;

export const AuthFailure = Schema.Struct({ error: AuthErrorCode });

export const Session = Schema.Struct({
  user: Schema.NullOr(User),
  lanHost: Schema.NullOr(Schema.String),
});
export type Session = typeof Session.Type;
