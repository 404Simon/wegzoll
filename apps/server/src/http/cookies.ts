import { Duration, Effect, Option } from "effect";
import { Cookies, type Headers, HttpServerResponse } from "effect/http";
import { Accounts, SESSION_LIFETIME } from "../auth/accounts.ts";
import { SecureCookies } from "../config.ts";

const SESSION_COOKIE = "wegzoll_session";

export const sessionToken = (headers: Headers.Headers): string | undefined =>
  Cookies.parseHeader(headers["cookie"] ?? "")[SESSION_COOKIE];

export const viewerFrom = Effect.fnUntraced(function* (headers: Headers.Headers) {
  const accounts = yield* Accounts;
  const token = sessionToken(headers);
  return token ? yield* accounts.userOf(token) : Option.none();
});

const cookieOptions = Effect.map(
  SecureCookies,
  (secure) => ({ httpOnly: true, sameSite: "lax", path: "/", secure }) as const,
);

export const withSession = (response: HttpServerResponse.HttpServerResponse, token: string) =>
  Effect.map(cookieOptions, (options) =>
    HttpServerResponse.setCookieUnsafe(response, SESSION_COOKIE, token, {
      ...options,
      maxAge: Duration.toMillis(SESSION_LIFETIME),
    }),
  );

export const withoutSession = (response: HttpServerResponse.HttpServerResponse) =>
  Effect.map(cookieOptions, (options) =>
    HttpServerResponse.expireCookieUnsafe(response, SESSION_COOKIE, options),
  );
