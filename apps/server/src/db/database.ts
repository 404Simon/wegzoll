import { SqliteClient } from "@effect/sql-sqlite-node";
import { makeWithDefaults } from "drizzle-orm/effect-sqlite-node";
import { migrate } from "drizzle-orm/effect-sqlite-node/migrator";
import { Context, Effect, FileSystem, Layer, Path } from "effect";
import { DatabaseFile, MIGRATIONS_FOLDER } from "../config.ts";

const connect = Effect.gen(function* () {
  const db = yield* makeWithDefaults();
  yield* migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return db;
});

export class Database extends Context.Service<Database, Effect.Success<typeof connect>>()(
  "wegzoll/Database",
) {
  static readonly layerAt = (filename: string) =>
    Layer.effect(Database, connect).pipe(Layer.provide(SqliteClient.layer({ filename })));

  static readonly layer = Layer.unwrap(
    Effect.gen(function* () {
      const filename = yield* DatabaseFile;
      const path = yield* Path.Path;
      const fs = yield* FileSystem.FileSystem;
      yield* fs.makeDirectory(path.dirname(filename), { recursive: true });
      return Database.layerAt(filename);
    }),
  );
}
