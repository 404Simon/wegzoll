import { NodeHttpServer, NodeRuntime, NodeServices } from "@effect/platform-node";
import { Config, Effect, FileSystem, Layer } from "effect";
import { HttpRouter, HttpServerResponse, HttpStaticServer } from "effect/http";
import { createServer } from "node:http";
import { Port, WEB_ROOT } from "./config.ts";
import { Database } from "./db/database.ts";
import { ApiLive, ServicesLive } from "./server.ts";

const SECURITY_HEADERS = {
  "content-security-policy":
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  "referrer-policy": "same-origin",
  "x-content-type-options": "nosniff",
};

const SecurityHeaders = HttpRouter.middleware(
  (handler) => Effect.map(handler, HttpServerResponse.setHeaders(SECURITY_HEADERS)),
  { global: true },
);

const WebApp = Layer.unwrap(
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    return (yield* fs.exists(WEB_ROOT))
      ? HttpStaticServer.layer({ root: WEB_ROOT, spa: true })
      : Layer.empty;
  }),
);

const ServerLive = HttpRouter.serve(Layer.mergeAll(ApiLive, WebApp, SecurityHeaders), {
  disableLogger: true,
}).pipe(
  Layer.provide(ServicesLive),
  Layer.provide(Database.layer),
  Layer.provide(NodeHttpServer.layerConfig(createServer, Config.all({ port: Port }))),
  Layer.provide(NodeServices.layer),
);

NodeRuntime.runMain(Layer.launch(ServerLive));
