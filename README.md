# Wegzoll

A property-trading road trip for 2 to 8 players. The 3D board runs in a browser, on a TV or on every
player's computer, and each player can use a phone as a private controller.

## Run it

Needs Node 22.18 or newer and pnpm 10.

```sh
pnpm install
pnpm build
pnpm start
```

Open <http://localhost:4400>. Phones on the same network join by scanning the QR code in the lobby.

| Variable         | Default           | Purpose                               |
| ---------------- | ----------------- | ------------------------------------- |
| `PORT`           | `4400`            | HTTP and WebSocket port               |
| `DATABASE_FILE`  | `data/wegzoll.db` | SQLite file with accounts and matches |
| `SECURE_COOKIES` | `false`           | Set to `true` when served over HTTPS  |

Migrations run on start. Back up the database file to back up everything.

## Install it on a phone

Installing needs an HTTPS address, so host Wegzoll first.

- Android: open the site in Chrome and choose Install app from the menu. Scanned QR codes then open in
  the installed app, unless the scanner uses its own browser.
- iPhone: open the site in Safari and choose Share, then Add to Home Screen. iOS always opens scanned
  QR codes in the browser, so sign in to the app and type the match code on the start page instead.

## Host it

To play over the internet, run the image `ghcr.io/404simon/wegzoll` behind an HTTPS proxy such as
Pangolin. [docs/deployment.md](docs/deployment.md) has the steps.

## Develop

| Command            | What it does                                           |
| ------------------ | ------------------------------------------------------ |
| `pnpm dev`         | Server on 4400, web app with hot reload on 4401        |
| `pnpm check`       | Format, lint (Oxlint with Effect rules) and type-check |
| `pnpm fix`         | The same, applying fixes                               |
| `pnpm test`        | Rules, simulated bot matches, server and client tests  |
| `pnpm db:generate` | Create a migration after changing the Drizzle schema   |

Property and vehicle pictures are rendered from the 3D models. After changing a model, run
`CHROMIUM=/path/to/chromium pnpm --filter @wegzoll/web portraits`.

## Layout

| Path                 | Contents                                                             |
| -------------------- | -------------------------------------------------------------------- |
| `packages/contracts` | Effect schemas for game state, actions, events and the RPC interface |
| `packages/game`      | Rules engine and bots: pure, seeded, no I/O                          |
| `apps/server`        | Effect HTTP and WebSocket server, Drizzle on SQLite                  |
| `apps/web`           | React app, Three.js world, phone controller                          |

The server owns the game. A client sends an action, the engine returns the next state and a list of
events, and every client gets both, with other players' secrets removed. Clients play the events back
with shared durations (`packages/game/src/pacing.ts`), so the board and the phones stay in step. Every
change is saved, so a match resumes after a pause, a dropped connection or a server restart.

## Place events

Stopping at a place sometimes triggers an event before the toll or the purchase. The two snack bars
have several, such as a chai that waives the next toll but costs a turn. Every other place and the
rest stop have one. Effects and odds are in `packages/game/src/incidents.ts`, texts in
`apps/web/src/i18n`.

## Express mode

A match runs for 15 or 20 minutes, then everyone gets one last round and the richest driver wins.

- Everyone starts with a few places and two secret tricks.
- A third die adds spaces, lets you choose where to stop or takes you on to the next free place.
- Declined places go to a sealed-bid auction.
- Two places of a group are enough to build, with at most two buildings per turn.
- Every round has a headline, such as doubled tolls in France or no tolls in Norway.
- Tolls rise to 1.5 times and then twice as the board turns from day to dusk to night.
- A bankrupt driver restarts with 800 instead of leaving, and their places go back on the market.
- A driver worth less than half of the leader gets a tailwind of 200 and a trick every round.
