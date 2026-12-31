import type { Action, Player, PlayerId, RuleError, TradeSide, TurboFace } from "@wegzoll/contracts";
import { BOARD_SIZE, JAM_FEE, propertyAt, redeemCost } from "./board.ts";
import { closeAuction, openAuction, passBid, placeBid } from "./auction.ts";
import { type Context, enter, playerIn } from "./draft.ts";
import { charge, demolish, goBankrupt, mortgage, nextLiquidation } from "./money.ts";
import { answerCard, answerChai, chargeToll, drawTrick, tow } from "./movement.ts";
import {
  buildCost,
  buildError,
  demolishError,
  isExpress,
  mortgageError,
  ownerOf,
  redeemError,
  takeoverPrice,
  tradeError,
  transferFee,
  trickError,
  type TrickUse,
} from "./queries.ts";
import { pick, rollDie } from "./random.ts";
import { nextTurn, progress } from "./turn.ts";

const TURBO_STEPS: Partial<Record<TurboFace, number>> = { plus1: 1, plus2: 2, plus3: 3 };

const isTurnOf = (ctx: Context, id: PlayerId): boolean => ctx.game.turn.player === id;

const turnError = (
  ctx: Context,
  id: PlayerId,
  ...phases: ReadonlyArray<Context["game"]["phase"]["_tag"]>
): RuleError | undefined => {
  if (!phases.includes(ctx.game.phase._tag)) return "wrong-phase";
  return isTurnOf(ctx, id) ? undefined : "not-your-turn";
};

const manageError = (ctx: Context, id: PlayerId): RuleError | undefined =>
  ctx.game.phase._tag === "Debt" && ctx.game.debts[0]?.debtor === id
    ? undefined
    : turnError(ctx, id, "Roll", "Buy", "Manage");

const progressDebt = (ctx: Context): void => {
  if (ctx.game.phase._tag === "Debt") progress(ctx);
};

const leaveJam = (ctx: Context, id: PlayerId): void => {
  playerIn(ctx.game, id).jam = 0;
  ctx.events.push({ _tag: "JamCleared", player: id });
};

const rollInJam = (ctx: Context, id: PlayerId, isDouble: boolean, total: number): void => {
  const player = playerIn(ctx.game, id);
  if (isDouble) {
    leaveJam(ctx, id);
    ctx.game.turn.pendingSteps = total;
    return;
  }
  player.jam -= 1;
  if (player.jam > 0) {
    ctx.events.push({ _tag: "StayedInJam", player: id });
    return;
  }
  leaveJam(ctx, id);
  charge(ctx, id, null, JAM_FEE, "jam");
  ctx.game.turn.pendingSteps = total;
};

const roll = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const error = turnError(ctx, id, "Roll");
  if (error) return error;
  const { game } = ctx;
  const { turn } = game;
  const player = playerIn(game, id);
  const express = isExpress(game);
  const inJam = player.jam > 0;
  const dice: [number, number] = [rollDie(ctx), rollDie(ctx)];
  const total = dice[0] + dice[1];
  const isDouble = dice[0] === dice[1];
  const turbo =
    express && !inJam
      ? pick<TurboFace>(ctx, ["plus1", "plus2", "plus3", "steer", "steer", "express"])
      : null;
  turn.dice = dice;
  turn.rollAgain = false;
  ctx.events.push({ _tag: "Rolled", player: id, dice, turbo });

  if (inJam) {
    rollInJam(ctx, id, isDouble, total);
  } else if (express) {
    if (isDouble) drawTrick(ctx, id);
    if (turbo === "steer") {
      const options = [...new Set([dice[0], dice[1], total])].sort((a, b) => a - b);
      enter(ctx, {
        _tag: "Steer",
        tiles: options.map((steps) => (player.tile + steps) % BOARD_SIZE),
      });
      return undefined;
    }
    turn.pendingExpress = turbo === "express";
    turn.pendingSteps = total + (turbo ? (TURBO_STEPS[turbo] ?? 0) : 0);
  } else {
    turn.doubles = isDouble ? turn.doubles + 1 : 0;
    if (turn.doubles === 3) {
      tow(ctx, id);
    } else {
      turn.rollAgain = isDouble;
      turn.pendingSteps = total;
    }
  }
  progress(ctx);
  return undefined;
};

const steer = (ctx: Context, id: PlayerId, tile: number): RuleError | undefined => {
  const { phase, turn } = ctx.game;
  if (phase._tag !== "Steer") return "wrong-phase";
  if (!isTurnOf(ctx, id)) return "not-your-turn";
  if (!phase.tiles.includes(tile)) return "invalid-target";
  const { tile: from } = playerIn(ctx.game, id);
  turn.pendingSteps = (tile - from + BOARD_SIZE) % BOARD_SIZE;
  progress(ctx);
  return undefined;
};

const payJam = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const player = playerIn(ctx.game, id);
  const error = turnError(ctx, id, "Roll");
  if (error) return error;
  if (player.jam === 0) return "wrong-phase";
  if (player.cash < JAM_FEE) return "not-enough-cash";
  leaveJam(ctx, id);
  charge(ctx, id, null, JAM_FEE, "jam");
  ctx.game.turn.rollAgain = true;
  progress(ctx);
  return undefined;
};

const usePass = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const player = playerIn(ctx.game, id);
  const error = turnError(ctx, id, "Roll");
  if (error) return error;
  if (player.jam === 0) return "wrong-phase";
  if (player.passes === 0) return "no-pass";
  player.passes -= 1;
  leaveJam(ctx, id);
  return undefined;
};

const card = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const { phase } = ctx.game;
  if (phase._tag !== "Card") return "wrong-phase";
  if (!isTurnOf(ctx, id)) return "not-your-turn";
  answerCard(ctx, id, phase.deck, phase.card);
  progress(ctx);
  return undefined;
};

const chai = (ctx: Context, id: PlayerId, accepted: boolean): RuleError | undefined => {
  const { phase } = ctx.game;
  if (phase._tag !== "Chai") return "wrong-phase";
  if (!isTurnOf(ctx, id)) return "not-your-turn";
  answerChai(ctx, id, phase.tollRule, accepted);
  progress(ctx);
  return undefined;
};

const payToll = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const { phase } = ctx.game;
  if (phase._tag !== "Toll") return "wrong-phase";
  if (!isTurnOf(ctx, id)) return "not-your-turn";
  chargeToll(ctx, id, phase.tile, phase.amount);
  progress(ctx);
  return undefined;
};

const collectToll = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const { phase, turn } = ctx.game;
  if (phase._tag !== "Toll" || !phase.collectable) return "wrong-phase";
  if (ownerOf(ctx.game, phase.tile) !== id) return "not-owner";
  chargeToll(ctx, turn.player, phase.tile, phase.amount);
  progress(ctx);
  return undefined;
};

const skipToll = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const { phase } = ctx.game;
  if (phase._tag !== "Toll" || phase.collectable) return "wrong-phase";
  if (!isTurnOf(ctx, id)) return "not-your-turn";
  const owner = ownerOf(ctx.game, phase.tile);
  if (owner) ctx.events.push({ _tag: "TollMissed", player: owner, tile: phase.tile });
  progress(ctx);
  return undefined;
};

const buy = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const { phase, deeds } = ctx.game;
  if (phase._tag !== "Buy") return "wrong-phase";
  if (!isTurnOf(ctx, id)) return "not-your-turn";
  const player = playerIn(ctx.game, id);
  const price = propertyAt(phase.tile)?.price ?? 0;
  const deed = deeds[phase.tile];
  if (!deed) return "invalid-target";
  if (player.cash < price) return "not-enough-cash";
  player.cash -= price;
  deed.owner = id;
  ctx.events.push({ _tag: "Bought", player: id, tile: phase.tile, price });
  progress(ctx);
  return undefined;
};

const decline = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const { phase, settings } = ctx.game;
  if (phase._tag !== "Buy") return "wrong-phase";
  if (!isTurnOf(ctx, id)) return "not-your-turn";
  if (settings.auctions) openAuction(ctx, phase.tile);
  else progress(ctx);
  return undefined;
};

const build = (ctx: Context, id: PlayerId, tile: number): RuleError | undefined => {
  const player = playerIn(ctx.game, id);
  const deed = ctx.game.deeds[tile];
  const error = turnError(ctx, id, "Roll", "Buy", "Manage") ?? buildError(ctx.game, player, tile);
  if (error || !deed) return error ?? "invalid-target";
  player.cash -= buildCost(ctx.game, tile);
  deed.level += 1;
  ctx.game.turn.builds += 1;
  ctx.events.push({ _tag: "Built", player: id, tile, level: deed.level });
  return undefined;
};

const manage = (
  ctx: Context,
  id: PlayerId,
  tile: number,
  check: (player: Player) => RuleError | undefined,
  perform: (ctx: Context, id: PlayerId, tile: number) => void,
): RuleError | undefined => {
  const error = manageError(ctx, id) ?? check(playerIn(ctx.game, id));
  if (error) return error;
  perform(ctx, id, tile);
  progressDebt(ctx);
  return undefined;
};

const redeem = (ctx: Context, id: PlayerId, tile: number): void => {
  const deed = ctx.game.deeds[tile];
  if (!deed) return;
  deed.mortgaged = false;
  playerIn(ctx.game, id).cash -= redeemCost(tile);
  ctx.events.push({ _tag: "Redeemed", player: id, tile });
};

const playTrick = (ctx: Context, id: PlayerId, use: TrickUse): RuleError | undefined => {
  const { game } = ctx;
  const player = playerIn(game, id);
  const error = turnError(ctx, id, "Roll") ?? trickError(game, player, use);
  if (error) return error;
  if (game.turn.trickPlayed || player.jam > 0) return "wrong-phase";
  game.turn.trickPlayed = true;
  player.tricks.splice(player.tricks.indexOf(use.trick), 1);
  ctx.events.push({
    _tag: "TrickPlayed",
    player: id,
    trick: use.trick,
    tile: use.tile,
    target: use.target,
  });
  const deed = use.tile === null ? undefined : game.deeds[use.tile];
  switch (use.trick) {
    case "shield":
      player.shield = true;
      break;
    case "roadblock":
      if (use.tile !== null) game.roadblocks.push(use.tile);
      break;
    case "festival":
      if (deed) deed.festival = true;
      break;
    case "swap": {
      if (!use.target) break;
      const target = playerIn(game, use.target);
      const from = player.tile;
      player.tile = target.tile;
      target.tile = from;
      ctx.events.push({
        _tag: "Swapped",
        player: id,
        target: target.id,
        from,
        to: player.tile,
      });
      break;
    }
    case "takeover": {
      if (!deed?.owner || use.tile === null) break;
      const amount = takeoverPrice(use.tile);
      player.cash -= amount;
      playerIn(game, deed.owner).cash += amount;
      ctx.events.push({
        _tag: "Paid",
        from: id,
        to: deed.owner,
        amount,
        reason: "takeover",
      });
      deed.owner = id;
      deed.festival = false;
      break;
    }
    case "cruise":
      game.turn.rollAgain = false;
      game.turn.pendingSteps = use.steps ?? 0;
      progress(ctx);
      break;
  }
  return undefined;
};

const OPEN_FOR_TRADE: ReadonlySet<string> = new Set([
  "Roll",
  "Card",
  "Chai",
  "Buy",
  "Manage",
  "Debt",
  "Steer",
]);

const offerTrade = (
  ctx: Context,
  from: PlayerId,
  offer: { readonly to: PlayerId; readonly give: TradeSide; readonly want: TradeSide },
): RuleError | undefined => {
  const { game } = ctx;
  if (!OPEN_FOR_TRADE.has(game.phase._tag)) return "wrong-phase";
  const trade = { id: game.nextTradeId, from, to: offer.to, give: offer.give, want: offer.want };
  const error = tradeError(game, trade);
  if (error) return error;
  game.nextTradeId += 1;
  if (isTurnOf(ctx, from)) game.turn.tradeOffered = true;
  const draft = structuredClone(trade) as Context["game"]["trades"][number];
  game.trades = [...game.trades.filter((other) => other.from !== from), draft];
  ctx.events.push({ _tag: "TradeOffered", trade });
  return undefined;
};

const acceptTrade = (ctx: Context, id: PlayerId, tradeId: number): RuleError | undefined => {
  const { game } = ctx;
  const trade = game.trades.find((candidate) => candidate.id === tradeId);
  if (!trade) return "trade-gone";
  if (trade.to !== id) return "not-owner";
  if (!OPEN_FOR_TRADE.has(game.phase._tag)) return "wrong-phase";
  const error = tradeError(game, trade);
  if (error) return error;
  const hand = (giver: PlayerId, taker: PlayerId, side: TradeSide) => {
    const from = playerIn(game, giver);
    const to = playerIn(game, taker);
    from.cash -= side.cash;
    to.cash += side.cash - transferFee(game, side.tiles);
    from.passes -= side.passes;
    to.passes += side.passes;
    return side.tiles.map((tile) => ({ tile, taker }));
  };
  const moves = [
    ...hand(trade.from, trade.to, trade.give),
    ...hand(trade.to, trade.from, trade.want),
  ];
  for (const { tile, taker } of moves) {
    const deed = game.deeds[tile];
    if (deed) deed.owner = taker;
  }
  game.trades = game.trades.filter((other) => other.id !== tradeId);
  ctx.events.push({ _tag: "TradeAccepted", trade });
  progressDebt(ctx);
  return undefined;
};

const closeTrade = (ctx: Context, id: PlayerId, tradeId: number): RuleError | undefined => {
  const { game } = ctx;
  const trade = game.trades.find((candidate) => candidate.id === tradeId);
  if (!trade) return "trade-gone";
  if (trade.to !== id && trade.from !== id) return "not-owner";
  game.trades = game.trades.filter((other) => other.id !== tradeId);
  ctx.events.push({ _tag: "TradeClosed", trade });
  return undefined;
};

const giveUp = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const debt = ctx.game.debts[0];
  if (ctx.game.phase._tag !== "Debt" || debt?.debtor !== id) return "wrong-phase";
  goBankrupt(ctx, id, debt.creditor);
  progress(ctx);
  return undefined;
};

const endTurn = (ctx: Context, id: PlayerId): RuleError | undefined => {
  const error = turnError(ctx, id, "Manage");
  if (error) return error;
  nextTurn(ctx);
  return undefined;
};

export const perform = (ctx: Context, id: PlayerId, action: Action): RuleError | undefined => {
  const { game } = ctx;
  switch (action._tag) {
    case "Roll":
      return roll(ctx, id);
    case "PayJam":
      return payJam(ctx, id);
    case "UsePass":
      return usePass(ctx, id);
    case "Steer":
      return steer(ctx, id, action.tile);
    case "AnswerCard":
      return card(ctx, id);
    case "AnswerChai":
      return chai(ctx, id, action.accept);
    case "PayToll":
      return payToll(ctx, id);
    case "CollectToll":
      return collectToll(ctx, id);
    case "SkipToll":
      return skipToll(ctx, id);
    case "Buy":
      return buy(ctx, id);
    case "Decline":
      return decline(ctx, id);
    case "Bid":
      return placeBid(ctx, id, action.amount);
    case "PassBid":
      return passBid(ctx, id);
    case "Build":
      return build(ctx, id, action.tile);
    case "Demolish":
      return manage(ctx, id, action.tile, (p) => demolishError(game, p, action.tile), demolish);
    case "Mortgage":
      return manage(ctx, id, action.tile, (p) => mortgageError(game, p, action.tile), mortgage);
    case "Redeem":
      return manage(ctx, id, action.tile, (p) => redeemError(game, p, action.tile), redeem);
    case "PlayTrick":
      return playTrick(ctx, id, action);
    case "OfferTrade":
      return offerTrade(ctx, id, action);
    case "AcceptTrade":
      return acceptTrade(ctx, id, action.trade);
    case "CloseTrade":
      return closeTrade(ctx, id, action.trade);
    case "GiveUp":
      return giveUp(ctx, id);
    case "EndTurn":
      return endTurn(ctx, id);
  }
};

const liquidate = (ctx: Context, id: PlayerId): void => {
  while (ctx.game.phase._tag === "Debt" && ctx.game.debts[0]?.debtor === id) {
    const step = nextLiquidation(ctx.game, id);
    perform(ctx, id, step);
    if (step._tag === "GiveUp") return;
  }
};

export const performTimeout = (ctx: Context): void => {
  const { phase, turn, debts } = ctx.game;
  switch (phase._tag) {
    case "Roll":
      perform(ctx, turn.player, { _tag: "Roll" });
      return;
    case "Steer":
      perform(ctx, turn.player, { _tag: "Steer", tile: phase.tiles.at(-1) ?? 0 });
      return;
    case "Card":
      perform(ctx, turn.player, { _tag: "AnswerCard" });
      return;
    case "Chai":
      perform(ctx, turn.player, { _tag: "AnswerChai", accept: false });
      return;
    case "Toll":
      if (phase.collectable) enter(ctx, { ...phase, collectable: false });
      else perform(ctx, turn.player, { _tag: "SkipToll" });
      return;
    case "Buy":
      perform(ctx, turn.player, { _tag: "Decline" });
      return;
    case "Auction":
    case "SealedAuction":
      closeAuction(ctx);
      return;
    case "Debt":
      if (debts[0]) liquidate(ctx, debts[0].debtor);
      return;
    case "Manage":
      perform(ctx, turn.player, { _tag: "EndTurn" });
      return;
    case "Over":
      return;
  }
};
