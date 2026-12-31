import {
  type Action,
  type CardId,
  type Game,
  Game as GameSchema,
  type PlayerId,
  type TradeSide,
} from "@wegzoll/contracts";
import { Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";
import { propertyAt, regionTiles } from "./board.ts";
import { INCIDENT_SPOTS, INCIDENTS } from "./incidents.ts";
import { applyAction, applyTimeout, createGame, pauseGame, resumeGame } from "./game.ts";
import { findPlayer, ownerOf, tollFor } from "./queries.ts";
import {
  act,
  CLASSIC,
  driveTo,
  EXPRESS,
  newGame,
  seats,
  withDeeds,
  withPlayer,
  withTrick,
} from "./testkit.ts";
import { eventsFor, viewFor } from "./view.ts";

const POSTCARD_TILE = 2;

const drawing = (card: CardId, game = newGame()): Game => {
  if (!game.secrets) throw new Error("A redacted game cannot be played");
  return driveTo({ ...game, secrets: { ...game.secrets, postcard: [card] } }, POSTCARD_TILE);
};

const current = (game: Game) => game.turn.player;
const rivalOf = (game: Game) => {
  const rival = game.players.find((player) => player.id !== current(game));
  if (!rival) throw new Error("No rival");
  return rival.id;
};
const cashOf = (game: Game, id: PlayerId) => findPlayer(game, id)?.cash ?? Number.NaN;
const errorOf = (game: Game, id: PlayerId, action: Action) => {
  const outcome = applyAction(game, id, action, 0);
  return "error" in outcome ? outcome.error : undefined;
};
const manage = (game: Game): Game => ({ ...game, phase: { _tag: "Manage" } });
const noTiles: TradeSide = { cash: 0, tiles: [], passes: 0 };
const trick = (use: Partial<Extract<Action, { _tag: "PlayTrick" }>>): Action => ({
  _tag: "PlayTrick",
  trick: "shield",
  tile: null,
  target: null,
  steps: null,
  ...use,
});
describe("turn order", () => {
  it("rejects a roll by the waiting player", () => {
    const game = newGame();
    expect(errorOf(game, rivalOf(game), { _tag: "Roll" })).toBe("not-your-turn");
  });

  it("is reproducible from its seed", () => {
    expect(newGame(CLASSIC, 4, 9)).toEqual(newGame(CLASSIC, 4, 9));
    expect(newGame(CLASSIC, 4, 9)).not.toEqual(newGame(CLASSIC, 4, 10));
  });

  it("never mutates the game it is given", () => {
    const game = newGame();
    const before = structuredClone(game);
    act(game, current(game), { _tag: "Roll" });
    expect(game).toEqual(before);
  });
});

describe("buying", () => {
  it("offers unowned land and hands over the deed for its price", () => {
    const landed = driveTo(newGame(), 39);
    expect(landed.phase).toEqual({ _tag: "Buy", tile: 39 });
    const bought = act(landed, current(landed), { _tag: "Buy" });
    expect(ownerOf(bought, 39)).toBe(current(landed));
    expect(cashOf(bought, current(landed))).toBe(1500 - 400);
  });

  it("auctions declined land to the highest bidder", () => {
    const landed = driveTo(newGame(), 39);
    const [seller, rival] = [current(landed), rivalOf(landed)];
    const open = act(landed, seller, { _tag: "Decline" });
    expect(errorOf(open, rival, { _tag: "Bid", amount: 5 })).toBe("bid-too-low");
    const bid = act(open, rival, { _tag: "Bid", amount: 30 });
    const sold = act(bid, seller, { _tag: "PassBid" });
    expect(ownerOf(sold, 39)).toBe(rival);
    expect(cashOf(sold, rival)).toBe(1470);
  });

  it("closes an auction without bids when time runs out", () => {
    const landed = driveTo(newGame(), 39);
    const open = act(landed, current(landed), { _tag: "Decline" });
    const closed = applyTimeout(open, open.deadline ?? 0).game;
    expect(ownerOf(closed, 39)).toBeNull();
    expect(closed.phase._tag).toBe("Manage");
  });

  it("keeps sealed bids hidden until everyone has bid", () => {
    const landed = driveTo(withDeeds(newGame(EXPRESS), [39], { owner: null }), 39);
    const [seller, rival] = [current(landed), rivalOf(landed)];
    const open = act(landed, seller, { _tag: "Decline" });
    const one = act(open, seller, { _tag: "Bid", amount: 50 });
    expect(viewFor(one, rival).phase).toMatchObject({ bids: [{ player: seller, amount: null }] });
    expect(viewFor(one, seller).phase).toMatchObject({ bids: [{ player: seller, amount: 50 }] });
    const done = act(one, rival, { _tag: "Bid", amount: 60 });
    expect(ownerOf(done, 39)).toBe(rival);
  });
});

describe("tolls", () => {
  it("moves the toll from visitor to owner", () => {
    const game = newGame();
    const [visitor, owner] = [current(game), rivalOf(game)];
    const paid = driveTo(withDeeds(game, [39], { owner }), 39);
    expect(cashOf(paid, visitor)).toBe(1450);
    expect(cashOf(paid, owner)).toBe(1550);
  });

  it("doubles on an unbuilt but complete group", () => {
    const game = newGame();
    const owner = rivalOf(game);
    expect(tollFor(withDeeds(game, [37, 39], { owner }), 39, 7)).toBe(100);
    expect(tollFor(withDeeds(game, [39], { owner }), 39, 7)).toBe(50);
  });

  it("charges nothing on mortgaged land", () => {
    const game = newGame();
    expect(tollFor(withDeeds(game, [39], { owner: rivalOf(game), mortgaged: true }), 39, 7)).toBe(
      0,
    );
  });

  it("scales stations with the number held and utilities with the dice", () => {
    const game = newGame();
    const owner = rivalOf(game);
    expect(tollFor(withDeeds(game, [5, 15, 25], { owner }), 5, 7)).toBe(100);
    expect(tollFor(withDeeds(game, [12], { owner }), 12, 7)).toBe(28);
    expect(tollFor(withDeeds(game, [12, 28], { owner }), 12, 7)).toBe(70);
  });

  describe("collected by hand", () => {
    const landOnToll = () => {
      const game = newGame({ ...CLASSIC, manualTolls: true });
      const visitor = current(game);
      const owner = rivalOf(game);
      const landed = driveTo(withDeeds(game, [39], { owner, festival: true }), 39);
      return {
        visitor,
        owner,
        landed,
        cashOf: (state: Game) => ({
          visitor: findPlayer(state, visitor)?.cash,
          owner: findPlayer(state, owner)?.cash,
        }),
      };
    };
    const afterWindow = (game: Game) => applyTimeout(game, game.deadline ?? 0).game;

    it("waits until the owner collects", () => {
      const { visitor, owner, landed, cashOf } = landOnToll();
      expect(cashOf(landed)).toEqual({ visitor: 1500, owner: 1500 });
      expect(applyAction(landed, visitor, { _tag: "CollectToll" }, 0)).toEqual({
        error: "not-owner",
      });
      const collected = act(landed, owner, { _tag: "CollectToll" });
      expect(cashOf(collected)).toEqual({ visitor: 1400, owner: 1600 });
      expect(collected.phase._tag).toBe("Manage");
    });

    it("lets the visitor pay without being asked", () => {
      const { visitor, landed, cashOf } = landOnToll();
      const paid = act(landed, visitor, { _tag: "PayToll" });
      expect(cashOf(paid)).toEqual({ visitor: 1400, owner: 1600 });
    });

    it("lets the visitor off once the owner has missed the window", () => {
      const { visitor, owner, landed, cashOf } = landOnToll();
      const skip: Action = { _tag: "SkipToll" };
      expect(applyAction(landed, visitor, skip, 0)).toEqual({ error: "wrong-phase" });
      expect(applyTimeout(landed, 14_000).game).toBe(landed);
      const missed = afterWindow(landed);
      expect(applyAction(missed, owner, { _tag: "CollectToll" }, 0)).toEqual({
        error: "wrong-phase",
      });
      const skipped = act(missed, visitor, skip);
      expect(cashOf(skipped)).toEqual({ visitor: 1500, owner: 1500 });
      expect(skipped.deeds[39]?.festival).toBe(true);
      expect(skipped.phase._tag).toBe("Manage");
    });

    it("still takes an honest payment after the window", () => {
      const { visitor, landed, cashOf } = landOnToll();
      const paid = act(afterWindow(landed), visitor, { _tag: "PayToll" });
      expect(cashOf(paid)).toEqual({ visitor: 1400, owner: 1600 });
    });

    it("asks a visitor who can't afford it to raise the cash", () => {
      const { visitor, owner, landed } = landOnToll();
      const broke = withPlayer(landed, visitor, { cash: 10 });
      expect(act(broke, owner, { _tag: "CollectToll" }).phase._tag).toBe("Debt");
    });
  });

  it("is waived once by a shield", () => {
    const game = newGame();
    const [visitor, owner] = [current(game), rivalOf(game)];
    const shielded = withPlayer(withDeeds(game, [39], { owner }), visitor, { shield: true });
    const landed = driveTo(shielded, 39);
    expect(cashOf(landed, visitor)).toBe(1500);
    expect(findPlayer(landed, visitor)?.shield).toBe(false);
  });
});

describe("building", () => {
  const bavaria = regionTiles("bavaria");
  const owning = (game: Game) => manage(withDeeds(game, bavaria, { owner: current(game) }));

  it("must stay even across the group", () => {
    const game = owning(newGame());
    const one = act(game, current(game), { _tag: "Build", tile: 21 });
    expect(errorOf(one, current(game), { _tag: "Build", tile: 21 })).toBe("uneven-build");
    expect(act(one, current(game), { _tag: "Build", tile: 23 }).deeds[23]?.level).toBe(1);
  });

  it("needs the whole group in classic and two of three in express", () => {
    const partly = (game: Game) => withDeeds(owning(game), [24], { owner: null });
    const classic = partly(newGame());
    expect(errorOf(classic, current(classic), { _tag: "Build", tile: 21 })).toBe("not-buildable");
    const express = partly(newGame(EXPRESS));
    expect(errorOf(express, current(express), { _tag: "Build", tile: 21 })).toBeUndefined();
  });

  it("is limited to two buildings per turn in express", () => {
    const game = owning(newGame(EXPRESS));
    const one = act(game, current(game), { _tag: "Build", tile: 21 });
    const two = act(one, current(game), { _tag: "Build", tile: 23 });
    expect(errorOf(two, current(game), { _tag: "Build", tile: 24 })).toBe("build-limit");
  });

  it("returns half the price on demolition", () => {
    const game = owning(newGame());
    const built = act(game, current(game), { _tag: "Build", tile: 21 });
    const razed = act(built, current(game), { _tag: "Demolish", tile: 21 });
    expect(cashOf(razed, current(game))).toBe(1500 - 75);
  });

  it("blocks mortgages while the group has buildings", () => {
    const game = owning(newGame());
    const built = act(game, current(game), { _tag: "Build", tile: 21 });
    expect(errorOf(built, current(game), { _tag: "Mortgage", tile: 23 })).toBe("has-buildings");
  });
});

describe("debt", () => {
  const indebted = () => {
    const game = newGame();
    const owner = rivalOf(game);
    const visitor = current(game);
    const deeds = withDeeds(withDeeds(game, [39], { owner, level: 5 }), [5], { owner: visitor });
    return { visitor, owner, game: withPlayer(deeds, visitor, { cash: 1950 }) };
  };

  it("waits for the debtor to raise cash, then settles on its own", () => {
    const { visitor, owner, game } = indebted();
    const landed = driveTo(game, 39);
    expect(landed.phase._tag).toBe("Debt");
    const settled = act(landed, visitor, { _tag: "Mortgage", tile: 5 });
    expect(settled.phase._tag).toBe("Manage");
    expect(cashOf(settled, visitor)).toBe(50);
    expect(cashOf(settled, owner)).toBe(3500);
  });

  it("hands everything to the creditor on bankruptcy and ends a duel", () => {
    const { visitor, owner, game } = indebted();
    const over = act(driveTo(game, 39), visitor, { _tag: "GiveUp" });
    expect(over.phase._tag).toBe("Over");
    expect(ownerOf(over, 5)).toBe(owner);
  });

  it("puts an express player back on the road instead of out", () => {
    const { visitor, owner, game } = indebted();
    const express = { ...game, settings: EXPRESS };
    const back = act(driveTo(express, 39), visitor, { _tag: "GiveUp" });
    expect(findPlayer(back, visitor)).toMatchObject({ bankrupt: false, cash: 800, breakdowns: 1 });
    expect(ownerOf(back, 5)).toBeNull();
    expect(cashOf(back, owner)).toBe(1500 + 1950);
  });
});

describe("the express tailwind", () => {
  const nextRound = (worthOfLast: number) => {
    const game = newGame(EXPRESS);
    const last = game.players[1];
    if (!last) throw new Error("No second player");
    const poor = withPlayer(withDeeds(game, [...game.deeds.keys()], { owner: null }), last.id, {
      cash: worthOfLast,
    });
    const ending: Game = manage({ ...poor, turn: { ...poor.turn, player: last.id } });
    const outcome = applyAction(ending, last.id, { _tag: "EndTurn" }, 0);
    if ("error" in outcome) throw new Error(outcome.error);
    return outcome.events.filter((event) => event._tag === "Paid" && event.reason === "tailwind");
  };

  it("helps a driver who has fallen far behind", () => {
    expect(nextRound(300)).toMatchObject([{ amount: 200 }]);
  });

  it("stays away from a close match", () => {
    expect(nextRound(1400)).toEqual([]);
  });
});

describe("incidents", () => {
  const visiting = (tile: number) => {
    const game = newGame();
    const [visitor, owner] = [current(game), rivalOf(game)];
    return { visitor, owner, game: withDeeds(game, [tile], { owner }) };
  };

  it("can all happen on the board", () => {
    const placed = Object.values(INCIDENT_SPOTS).flatMap((spot) => spot?.incidents ?? []);
    expect(new Set(placed)).toEqual(new Set(Object.keys(INCIDENTS)));
  });

  it("offer chai before the toll and waive it for whoever stays", () => {
    const { visitor, game } = visiting(11);
    const offered = driveTo(game, 11, { incident: "chai" });
    expect(offered.phase).toEqual({ _tag: "Chai", tile: 11, tollRule: "normal" });
    const drunk = act(offered, visitor, { _tag: "AnswerChai", accept: true });
    expect(findPlayer(drunk, visitor)).toMatchObject({ cash: 1500, shield: false, sitsOut: true });
  });

  it("keep the free toll of a chai for later when none is due", () => {
    const offered = driveTo(newGame(), 11, { incident: "chai" });
    const drunk = act(offered, current(offered), { _tag: "AnswerChai", accept: true });
    expect(drunk.phase).toEqual({ _tag: "Buy", tile: 11 });
    expect(findPlayer(drunk, current(drunk))).toMatchObject({ shield: true, sitsOut: true });
  });

  it("charge the toll when the chai is declined or time runs out", () => {
    const { visitor, owner, game } = visiting(11);
    const offered = driveTo({ ...game, settings: { ...CLASSIC, turnSeconds: 45 } }, 11, {
      incident: "chai",
    });
    const declined = act(offered, visitor, { _tag: "AnswerChai", accept: false });
    expect(cashOf(declined, visitor)).toBe(1490);
    expect(cashOf(declined, owner)).toBe(1510);
    expect(cashOf(applyTimeout(offered, offered.deadline ?? 0).game, visitor)).toBe(1490);
  });

  it("let only the guest answer", () => {
    const offered = driveTo(newGame(), 21, { incident: "chai" });
    const answer: Action = { _tag: "AnswerChai", accept: true };
    expect(errorOf(offered, rivalOf(offered), answer)).toBe("not-your-turn");
    expect(errorOf(newGame(), current(newGame()), answer)).toBe("wrong-phase");
  });

  it("halve the toll for a wrap without falafel, or refund it", () => {
    const { visitor, owner, game } = visiting(11);
    const paid = driveTo(game, 11, { incident: "falafel" });
    expect([cashOf(paid, visitor), cashOf(paid, owner)]).toEqual([1495, 1505]);
    const refunded = driveTo(newGame(), 11, { incident: "falafel" });
    expect(cashOf(refunded, current(refunded))).toBe(1530);
    expect(refunded.phase._tag).toBe("Buy");
  });

  it("send a driver full of baklava back to the dice", () => {
    const { visitor, game } = visiting(21);
    const landed = driveTo(game, 21, { incident: "baklava" });
    expect(landed.phase._tag).toBe("Roll");
    expect(current(landed)).toBe(visitor);
  });

  it("waive the toll in the fog", () => {
    const { visitor, game } = visiting(14);
    const landed = driveTo(game, 14, { incident: "fog" });
    expect(findPlayer(landed, visitor)).toMatchObject({ cash: 1500, shield: false });
  });

  it("never fine more than a driver holds", () => {
    const poor = withPlayer(newGame(), current(newGame()), { cash: 12 });
    const landed = driveTo(poor, 39, { incident: "umbrella" });
    expect(cashOf(landed, current(landed))).toBe(0);
    expect(landed.phase).toEqual({ _tag: "Buy", tile: 39 });
  });

  it("cost exactly one turn when a driver sits out", () => {
    const { visitor, owner, game } = visiting(34);
    const landed = driveTo(game, 34, { incident: "drawbridge" });
    const second = act(landed, visitor, { _tag: "EndTurn" });
    const third = act(manage(second), owner, { _tag: "EndTurn" });
    expect(current(third)).toBe(owner);
    expect(third.round).toBe(landed.round + 1);
    expect(current(act(manage(third), owner, { _tag: "EndTurn" }))).toBe(visitor);
  });

  it("load matches saved before drivers could sit out", () => {
    const game = newGame();
    const saved = {
      ...game,
      players: game.players.map((player) =>
        Object.fromEntries(Object.entries(player).filter(([key]) => key !== "sitsOut")),
      ),
    };
    expect(Schema.decodeUnknownSync(GameSchema)(saved)).toEqual(game);
  });
});

describe("the traffic jam", () => {
  it("is left by paying the fee before rolling", () => {
    const game = newGame();
    const jammed = withPlayer(game, current(game), { tile: 10, jam: 3 });
    const freed = act(jammed, current(game), { _tag: "PayJam" });
    expect(findPlayer(freed, current(game))).toMatchObject({ jam: 0, cash: 1450 });
    expect(freed.phase._tag).toBe("Roll");
  });

  it("swallows whoever lands on the tow tile", () => {
    const towed = driveTo(newGame(), 30);
    expect(findPlayer(towed, current(towed))).toMatchObject({ tile: 10, jam: 3 });
  });
});

describe("trades", () => {
  it("swap deeds and cash, and only the addressee may accept", () => {
    const start = newGame();
    const [from, to] = [current(start), rivalOf(start)];
    const game = withDeeds(start, [39], { owner: to });
    const offered = act(game, from, {
      _tag: "OfferTrade",
      to,
      give: { ...noTiles, cash: 500 },
      want: { ...noTiles, tiles: [39] },
    });
    expect(errorOf(offered, from, { _tag: "AcceptTrade", trade: 1 })).toBe("not-owner");
    const done = act(offered, to, { _tag: "AcceptTrade", trade: 1 });
    expect(ownerOf(done, 39)).toBe(from);
    expect(cashOf(done, to)).toBe(2000);
  });

  it("refuse land the giver does not own and more cash than they hold", () => {
    const game = newGame();
    const [from, to] = [current(game), rivalOf(game)];
    const offer = (give: TradeSide) =>
      errorOf(game, from, { _tag: "OfferTrade", to, give, want: noTiles });
    expect(offer({ ...noTiles, tiles: [39] })).toBe("not-owner");
    expect(offer({ ...noTiles, tiles: [], cash: 9999 })).toBe("not-enough-cash");
  });
});

describe("tricks", () => {
  it("stop a vehicle at a roadblock and clear it", () => {
    const game = { ...newGame(), roadblocks: [4] };
    const stopped = driveTo(game, 8, { steps: 7 });
    expect(findPlayer(stopped, current(game))?.tile).toBe(4);
    expect(stopped.roadblocks).toEqual([]);
  });

  it("take over a rival's land at one and a half times its price", () => {
    const start = newGame(EXPRESS);
    const [taker, owner] = [current(start), rivalOf(start)];
    const game = withTrick(withDeeds(start, [39], { owner }), taker, "takeover");
    const taken = act(game, taker, trick({ trick: "takeover", tile: 39 }));
    expect(ownerOf(taken, 39)).toBe(taker);
    expect(cashOf(taken, owner)).toBe(1500 + (propertyAt(39)?.price ?? 0) * 1.5);
  });

  it("use up the roll that paying out of the jam grants", () => {
    const start = newGame(EXPRESS);
    const id = current(start);
    const jammed = withPlayer(withTrick(start, id, "cruise"), id, { tile: 10, jam: 1 });
    const freed = act(jammed, id, { _tag: "PayJam" });
    const parked = act(freed, id, trick({ trick: "cruise", steps: 10 }));
    expect(findPlayer(parked, id)?.tile).toBe(20);
    expect(parked.phase._tag === "Roll" && current(parked) === id).toBe(false);
  });

  it("stay secret from everyone else", () => {
    const game = newGame(EXPRESS);
    const [me, rival] = [current(game), rivalOf(game)];
    const seen = viewFor(game, rival);
    expect(findPlayer(seen, me)?.tricks).toEqual([null, null]);
    expect(findPlayer(seen, rival)?.tricks).not.toContain(null);
    expect(seen.secrets).toBeNull();
    const drawn = [{ _tag: "TrickDrawn", player: me, trick: "swap" }] as const;
    expect(eventsFor(drawn, rival)).toEqual([{ ...drawn[0], trick: null }]);
  });
});

describe("pausing", () => {
  it("freezes the clock and rejects moves", () => {
    const { game } = createGame(EXPRESS, seats(2), 1, 0);
    const paused = pauseGame(game, 5_000);
    expect(errorOf(paused, current(game), { _tag: "Roll" })).toBe("paused");
    const resumed = resumeGame(paused, 65_000);
    expect(resumed.endsAt).toBe((game.endsAt ?? 0) + 60_000);
    expect(resumed.deadline).toBe((game.deadline ?? 0) + 60_000);
  });
});

describe("cards", () => {
  it("wait until whoever drew them pays", () => {
    const drawn = drawing("postcard-note-cardano");
    expect(drawn.phase).toEqual({ _tag: "Card", deck: "postcard", card: "postcard-note-cardano" });
    expect(cashOf(drawn, current(drawn))).toBe(1500);
    const paid = act(drawn, current(drawn), { _tag: "AnswerCard" });
    expect(cashOf(paid, current(drawn))).toBe(1380);
    expect(paid.phase._tag).toBe("Manage");
  });

  it("wait until whoever drew them collects", () => {
    const drawn = drawing("postcard-note-steppi");
    const collected = act(drawn, current(drawn), { _tag: "AnswerCard" });
    expect(cashOf(collected, current(drawn))).toBe(1580);
  });

  it("send the driver on only after the answer", () => {
    const drawn = drawing("postcard-doener");
    expect(findPlayer(drawn, current(drawn))?.tile).toBe(POSTCARD_TILE);
    const driven = act(drawn, current(drawn), { _tag: "AnswerCard" });
    expect(findPlayer(driven, current(drawn))?.tile).toBe(11);
    expect(["Buy", "Chai"]).toContain(driven.phase._tag);
  });

  it("can only be answered by whoever drew them", () => {
    const drawn = drawing("postcard-note-ash");
    expect(errorOf(drawn, rivalOf(drawn), { _tag: "AnswerCard" })).toBe("not-your-turn");
    expect(errorOf(newGame(), current(newGame()), { _tag: "AnswerCard" })).toBe("wrong-phase");
  });

  it("are answered when time runs out", () => {
    const drawn = drawing("postcard-note-ash", newGame({ ...CLASSIC, turnSeconds: 45 }));
    const { game } = applyTimeout(drawn, drawn.deadline ?? 0);
    expect(cashOf(game, current(drawn))).toBe(1410);
  });

  it("ask for money that is missing", () => {
    const drawn = drawing("postcard-leak-lawyer");
    const broke = withPlayer(drawn, current(drawn), { cash: 40 });
    const asked = act(broke, current(drawn), { _tag: "AnswerCard" });
    expect(asked.phase._tag).toBe("Debt");
    expect(asked.debts[0]?.amount).toBe(150);
  });
});
