import {
  AuthFailure,
  type AuthErrorCode,
  Credentials,
  PairingToken,
  Session,
  User,
} from "@wegzoll/contracts";
import { Effect, Option } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { Accounts, AuthError, type SignedIn } from "../auth/accounts.ts";
import { sessionToken, viewerFrom, withoutSession, withSession } from "./cookies.ts";
import { lanHost } from "./network.ts";

const STATUS: Record<AuthErrorCode, number> = {
  "invalid-input": 400,
  "username-taken": 409,
  "wrong-credentials": 401,
  "too-many-attempts": 429,
  "pairing-expired": 410,
  "not-signed-in": 401,
};

const encodeFailure = HttpServerResponse.schemaJson(AuthFailure);
const encodeUser = HttpServerResponse.schemaJson(User);
const encodeSession = HttpServerResponse.schemaJson(Session);

const respond = <R>(signIn: Effect.Effect<SignedIn, AuthError, R>) =>
  signIn.pipe(
    Effect.flatMap(({ user, token }) =>
      Effect.flatMap(encodeUser(user), (response) => withSession(response, token)),
    ),
    Effect.catchTag("AuthError", ({ code }) =>
      encodeFailure({ error: code }, { status: STATUS[code] }),
    ),
  );

const invalidInput = () => new AuthError({ code: "invalid-input" });

const credentials = HttpServerRequest.schemaBodyJson(Credentials).pipe(
  Effect.mapError(invalidInput),
);

export const AuthRoutes = HttpRouter.use(
  Effect.fnUntraced(function* (router) {
    const accounts = yield* Accounts;

    yield* router.add(
      "GET",
      "/api/session",
      Effect.gen(function* () {
        const { headers } = yield* HttpServerRequest.HttpServerRequest;
        const user = yield* viewerFrom(headers);
        return yield* encodeSession({ user: Option.getOrNull(user), lanHost: lanHost() });
      }),
    );
    yield* router.add(
      "POST",
      "/api/register",
      respond(Effect.flatMap(credentials, accounts.register)),
    );
    yield* router.add("POST", "/api/login", respond(Effect.flatMap(credentials, accounts.login)));
    yield* router.add(
      "POST",
      "/api/pair",
      respond(
        HttpServerRequest.schemaBodyJson(PairingToken).pipe(
          Effect.mapError(invalidInput),
          Effect.flatMap(({ token }) => accounts.redeemPairing(token)),
        ),
      ),
    );
    yield* router.add(
      "POST",
      "/api/logout",
      Effect.gen(function* () {
        const { headers } = yield* HttpServerRequest.HttpServerRequest;
        const token = sessionToken(headers);
        if (token) yield* accounts.logout(token);
        return yield* withoutSession(HttpServerResponse.empty());
      }),
    );
  }),
);
