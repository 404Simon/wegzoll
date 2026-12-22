import { NodeCrypto } from "@effect/platform-node";
import { Layer } from "effect";
import { Kdf, Password } from "effect/crypto";
import { RateLimiter } from "effect/persistence";
import { Accounts } from "./auth/accounts.ts";
import { AuthRoutes } from "./http/auth-routes.ts";
import { RpcRoutes } from "./http/rpc.ts";
import { Matches } from "./match/matches.ts";
import { MatchStore } from "./match/store.ts";

const CryptoLive = Password.layer({ algorithm: Kdf.pbkdf2Sha256 }).pipe(
  Layer.provideMerge(NodeCrypto.layer),
);

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const ServicesLive = Layer.mergeAll(
  Accounts.layer,
  Matches.layer.pipe(Layer.provide(MatchStore.layer)),
).pipe(Layer.provide([CryptoLive, RateLimiterLive]));

export const ApiLive = Layer.mergeAll(AuthRoutes, RpcRoutes);
