import type { Game, MatchCode, MatchStatus, Seat, Settings, UserId } from "@wegzoll/contracts";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text().$type<UserId>().primaryKey(),
  username: text().notNull(),
  usernameKey: text("username_key").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: integer("created_at").notNull(),
});

const ownerId = () =>
  text("user_id")
    .$type<UserId>()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

export const sessions = sqliteTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: ownerId(),
    expiresAt: integer("expires_at").notNull(),
  },
  (table) => [index("sessions_expires_at").on(table.expiresAt)],
);

export const pairings = sqliteTable("pairings", {
  tokenHash: text("token_hash").primaryKey(),
  userId: ownerId(),
  expiresAt: integer("expires_at").notNull(),
});

export const matches = sqliteTable("matches", {
  code: text().$type<MatchCode>().primaryKey(),
  hostId: text("host_id")
    .$type<UserId>()
    .notNull()
    .references(() => users.id),
  status: text().$type<MatchStatus>().notNull(),
  settings: text({ mode: "json" }).$type<Settings>().notNull(),
  seats: text({ mode: "json" }).$type<ReadonlyArray<Seat>>().notNull(),
  game: text({ mode: "json" }).$type<Game>(),
  updatedAt: integer("updated_at").notNull(),
});

export const matchPlayers = sqliteTable(
  "match_players",
  {
    code: text()
      .$type<MatchCode>()
      .notNull()
      .references(() => matches.code, { onDelete: "cascade" }),
    userId: ownerId(),
  },
  (table) => [
    primaryKey({ columns: [table.code, table.userId] }),
    index("match_players_user").on(table.userId),
  ],
);
