import { type Game, Game as GameSchema } from "@wegzoll/contracts";
import { Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";
import { HOTEL } from "./board.ts";
import { housesLeft, hotelsLeft } from "./queries.ts";
import { CLASSIC, EXPRESS, playOut } from "./testkit.ts";

const assertSound = (game: Game): void => {
  for (const player of game.players) {
    if (player.cash < 0 || !Number.isInteger(player.cash)) {
      throw new Error(`${player.name} holds ${player.cash}`);
    }
  }
  for (const deed of game.deeds) {
    if (!deed) continue;
    const owner = game.players.find((player) => player.id === deed.owner);
    if (deed.owner && !owner) throw new Error("Deed owned by a stranger");
    if (owner?.bankrupt) throw new Error("Deed owned by a bankrupt player");
    if (deed.level < 0 || deed.level > HOTEL) throw new Error(`Level ${deed.level}`);
    if (deed.level > 0 && (deed.mortgaged || !deed.owner)) throw new Error("Invalid building");
  }
  if (housesLeft(game) < 0 || hotelsLeft(game) < 0) throw new Error("The bank ran out of houses");
};

const seeds = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

describe("full matches between bots", () => {
  it.each([2, 4, 6, 8])("stays sound in classic with %i players", (players) => {
    const results = seeds(8).map((seed) => playOut(CLASSIC, players, seed, assertSound));
    const finished = results.filter(({ game }) => game.phase._tag === "Over");
    expect(finished.length).toBeGreaterThan(results.length * 0.8);
  });

  it.each([2, 4, 6, 8])("finishes express on the clock with %i players", (players) => {
    for (const seed of seeds(8)) {
      const { game, minutes } = playOut(EXPRESS, players, seed, assertSound);
      expect(game.phase._tag).toBe("Over");
      expect(minutes).toBeGreaterThan(15);
      expect(minutes).toBeLessThan(21);
    }
  });

  it.each([CLASSIC, EXPRESS])("stays sound with tolls collected by hand in $mode", (settings) => {
    for (const seed of seeds(4)) {
      const { game } = playOut({ ...settings, manualTolls: true }, 4, seed, assertSound);
      expect(game.phase._tag).toBe("Over");
    }
  });

  it("reaches every kind of event", () => {
    const tags = new Set(
      seeds(12).flatMap((seed) => [
        ...playOut(CLASSIC, 4, seed, assertSound).tags,
        ...playOut(EXPRESS, 4, seed, assertSound).tags,
      ]),
    );
    expect([...tags].sort()).toMatchInlineSnapshot(`
      [
        "AuctionEnded",
        "AuctionStarted",
        "BidPlaced",
        "Bought",
        "Built",
        "CardAnswered",
        "CardDrawn",
        "ChaiAnswered",
        "Demolished",
        "Drove",
        "FinalRound",
        "GameEnded",
        "HeadlineChanged",
        "IncidentHappened",
        "JamCleared",
        "Mortgaged",
        "Paid",
        "Redeemed",
        "RoadblockHit",
        "Rolled",
        "SatOut",
        "StayedInJam",
        "TollWaived",
        "TollsRaised",
        "Towed",
        "TradeAccepted",
        "TradeOffered",
        "TrickDrawn",
        "TrickPlayed",
        "TurnStarted",
        "WentBankrupt",
      ]
    `);
  });

  it("produces states that survive a save and load", () => {
    const codec = Schema.fromJsonString(GameSchema);
    const { game } = playOut(EXPRESS, 4, 7, () => undefined, 150);
    expect(Schema.decodeSync(codec)(Schema.encodeSync(codec)(game))).toEqual(game);
  });
});
