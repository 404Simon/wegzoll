import type { Game, PayReason, PlayerId } from "@wegzoll/contracts";
import { HOTEL, mortgageValue, propertyAt } from "./board.ts";
import { type Context, playerIn } from "./draft.ts";
import {
  activePlayers,
  buildCost,
  demolishError,
  findPlayer,
  housesLeft,
  isExpress,
  levelOf,
  mortgageError,
  tilesOwnedBy,
  transferFee,
} from "./queries.ts";

const RESTART_CASH = 800;

export const receive = (
  ctx: Context,
  player: PlayerId,
  amount: number,
  reason: PayReason,
): void => {
  playerIn(ctx.game, player).cash += amount;
  ctx.events.push({ _tag: "Paid", from: null, to: player, amount, reason });
};

export const charge = (
  ctx: Context,
  debtor: PlayerId,
  creditor: PlayerId | null,
  amount: number,
  reason: PayReason,
): void => {
  if (amount > 0) ctx.game.debts.push({ debtor, creditor, amount, reason });
};

const POT_REASONS: ReadonlySet<PayReason> = new Set(["tax", "card", "jam", "incident"]);

export const settleNextDebt = (ctx: Context): boolean => {
  const debt = ctx.game.debts[0];
  if (!debt) return true;
  const debtor = playerIn(ctx.game, debt.debtor);
  if (debtor.cash < debt.amount) return false;
  ctx.game.debts.shift();
  debtor.cash -= debt.amount;
  if (debt.creditor) playerIn(ctx.game, debt.creditor).cash += debt.amount;
  else if (ctx.game.settings.restStopPot && POT_REASONS.has(debt.reason)) {
    ctx.game.pot += debt.amount;
  }
  ctx.events.push({
    _tag: "Paid",
    from: debt.debtor,
    to: debt.creditor,
    amount: debt.amount,
    reason: debt.reason,
  });
  return true;
};

export const demolish = (ctx: Context, player: PlayerId, tile: number): void => {
  const deed = ctx.game.deeds[tile];
  const property = propertyAt(tile);
  if (!deed || property?.kind !== "street") return;
  const level = deed.level === HOTEL ? Math.min(HOTEL - 1, housesLeft(ctx.game)) : deed.level - 1;
  playerIn(ctx.game, player).cash += ((deed.level - level) * property.buildCost) / 2;
  deed.level = level;
  ctx.events.push({ _tag: "Demolished", player, tile, level });
};

export const mortgage = (ctx: Context, player: PlayerId, tile: number): void => {
  const deed = ctx.game.deeds[tile];
  if (!deed) return;
  deed.mortgaged = true;
  playerIn(ctx.game, player).cash += mortgageValue(tile);
  ctx.events.push({ _tag: "Mortgaged", player, tile });
};

export type Liquidation =
  | { readonly _tag: "Demolish" | "Mortgage"; readonly tile: number }
  | { readonly _tag: "GiveUp" };

export const nextLiquidation = (game: Game, id: PlayerId): Liquidation => {
  const player = findPlayer(game, id);
  if (!player) return { _tag: "GiveUp" };
  const owned = tilesOwnedBy(game, id);
  const mortgageable = owned
    .filter((tile) => !mortgageError(game, player, tile))
    .sort((a, b) => mortgageValue(a) - mortgageValue(b))[0];
  if (mortgageable !== undefined) return { _tag: "Mortgage", tile: mortgageable };
  const demolishable = owned
    .filter((tile) => !demolishError(game, player, tile))
    .sort((a, b) => buildCost(game, a) - buildCost(game, b))[0];
  return demolishable === undefined ? { _tag: "GiveUp" } : { _tag: "Demolish", tile: demolishable };
};

export const goBankrupt = (ctx: Context, id: PlayerId, creditor: PlayerId | null): void => {
  const { game } = ctx;
  const player = playerIn(game, id);
  const out = !isExpress(game);
  const heir = creditor ? playerIn(game, creditor) : undefined;
  const newOwner = out ? (heir?.id ?? null) : null;
  const tiles = tilesOwnedBy(game, id);
  for (const tile of tiles) {
    const deed = game.deeds[tile];
    const property = propertyAt(tile);
    if (!deed) continue;
    if (property?.kind === "street") {
      player.cash += (levelOf(game, tile) * property.buildCost) / 2;
    }
    deed.level = 0;
    deed.festival = false;
    deed.owner = newOwner;
    if (!newOwner) deed.mortgaged = false;
  }
  if (heir) {
    heir.cash += player.cash;
    heir.passes += player.passes;
    if (newOwner) heir.cash -= Math.min(heir.cash, transferFee(game, tiles));
  }
  player.cash = out ? 0 : RESTART_CASH;
  player.passes = 0;
  player.breakdowns += 1;
  player.bankrupt = out;
  game.trades = game.trades.filter((trade) => trade.from !== id && trade.to !== id);
  game.debts = game.debts
    .filter((debt) => debt.debtor !== id)
    .map((debt) => (out && debt.creditor === id ? { ...debt, creditor: null } : debt));
  ctx.events.push({ _tag: "WentBankrupt", player: id, creditor, out });
};

export const isDecided = (ctx: Context): boolean => activePlayers(ctx.game).length === 1;
