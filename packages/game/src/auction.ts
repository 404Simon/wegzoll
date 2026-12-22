import type { PlayerId, RuleError } from "@wegzoll/contracts";
import { type Context, enter, playerIn } from "./draft.ts";
import { activePlayers, isExpress } from "./queries.ts";
import { progress } from "./turn.ts";

export const MIN_BID = 10;

export const openAuction = (ctx: Context, tile: number): void => {
  ctx.events.push({ _tag: "AuctionStarted", tile });
  enter(
    ctx,
    isExpress(ctx.game)
      ? { _tag: "SealedAuction", tile, bids: [] }
      : { _tag: "Auction", tile, bid: 0, bidder: null, passed: [] },
  );
};

const award = (ctx: Context, tile: number, winner: PlayerId | null, amount: number): void => {
  const deed = ctx.game.deeds[tile];
  if (!winner || !deed) return;
  playerIn(ctx.game, winner).cash -= amount;
  deed.owner = winner;
};

export const closeAuction = (ctx: Context): void => {
  const { phase } = ctx.game;
  if (phase._tag === "Auction") {
    award(ctx, phase.tile, phase.bidder, phase.bid);
    ctx.events.push({
      _tag: "AuctionEnded",
      tile: phase.tile,
      winner: phase.bidder,
      amount: phase.bid,
      bids: [],
    });
  }
  if (phase._tag === "SealedAuction") {
    const best = phase.bids.reduce<{ player: PlayerId | null; amount: number }>(
      (leader, bid) =>
        (bid.amount ?? 0) > leader.amount
          ? { player: bid.player, amount: bid.amount ?? 0 }
          : leader,
      { player: null, amount: 0 },
    );
    award(ctx, phase.tile, best.player, best.amount);
    ctx.events.push({
      _tag: "AuctionEnded",
      tile: phase.tile,
      winner: best.player,
      amount: best.amount,
      bids: phase.bids,
    });
  }
  progress(ctx);
};

const closeWhenSettled = (ctx: Context): void => {
  const { game } = ctx;
  const { phase } = game;
  if (phase._tag === "SealedAuction") {
    if (phase.bids.length >= activePlayers(game).length) closeAuction(ctx);
    return;
  }
  if (phase._tag !== "Auction") return;
  const canStillBid = activePlayers(game).some(
    (player) => player.id !== phase.bidder && !phase.passed.includes(player.id),
  );
  if (!canStillBid) closeAuction(ctx);
};

export const placeBid = (ctx: Context, id: PlayerId, amount: number): RuleError | undefined => {
  const { phase } = ctx.game;
  const player = playerIn(ctx.game, id);
  if (player.bankrupt) return "wrong-phase";
  if (amount > player.cash) return "not-enough-cash";
  if (phase._tag === "SealedAuction") {
    if (phase.bids.some((bid) => bid.player === id)) return "wrong-phase";
    if (amount !== 0 && amount < MIN_BID) return "bid-too-low";
    phase.bids.push({ player: id, amount });
    closeWhenSettled(ctx);
    return undefined;
  }
  if (phase._tag !== "Auction" || phase.passed.includes(id)) return "wrong-phase";
  if (phase.bidder === id || amount < phase.bid + MIN_BID) return "bid-too-low";
  phase.bid = amount;
  phase.bidder = id;
  ctx.deadlineStale = true;
  ctx.events.push({ _tag: "BidPlaced", player: id, amount });
  closeWhenSettled(ctx);
  return undefined;
};

export const passBid = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const { phase } = ctx.game;
  if (phase._tag === "SealedAuction") return placeBid(ctx, id, 0);
  if (phase._tag !== "Auction" || phase.bidder === id || phase.passed.includes(id)) {
    return "wrong-phase";
  }
  phase.passed.push(id);
  closeWhenSettled(ctx);
  return undefined;
};
