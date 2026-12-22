import { Config } from "effect";
import { fileURLToPath } from "node:url";

const fromPackage = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export const MIGRATIONS_FOLDER = fromPackage("../drizzle");
export const WEB_ROOT = fromPackage("../../web/dist");

export const Port = Config.Port("PORT").pipe(Config.withDefault(4400));

export const DatabaseFile = Config.String("DATABASE_FILE").pipe(
  Config.withDefault(fromPackage("../../../data/wegzoll.db")),
);

export const SecureCookies = Config.Boolean("SECURE_COOKIES").pipe(Config.withDefault(false));
