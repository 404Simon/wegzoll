import type { Action, Game, Player, PlayerId, Trade } from "@wegzoll/contracts";
import {
  BOARD_SIZE,
  JAM_FEE,
  propertyAt,
  redeemCost,
  regionTiles,
  STATION_TILES,
  UTILITY_TILES,
} from "./board.ts";
import { MIN_BID } from "./auction.ts";
import { nextLiquidation } from "./money.ts";
import {
  activePlayers,
  buildCost,
  buildError,
  controlSize,
  deedAt,
  findPlayer,
  isExpress,
  ownerOf,
  redeemError,
  takeoverPrice,
  tilesOwnedBy,
  tollDue,
  tollFor,
  tradeError,
  trickError,
  type TrickUse,
} from "./queries.ts";

export interface BotMove {
  readonly player: PlayerId;
  readonly action: Action;
}

const AVERAGE_ROLL = 7;
const MIN_TRADE_GAIN = 20;
const FAIR_SHARE = 0.4;
const CHAI_WORTHY_TOLL = 100;

const reserveOf = (game: Game): number => (isExpress(game) ? 80 : 150);

const portfolioValue = (game: Game, tiles: ReadonlySet<number>): number =>
  [...tiles].reduce((sum, tile) => {
    const property = propertyAt(tile);
    if (!property) return sum;
    const held = (group: ReadonlyArray<number>) => group.filter((other) => tiles.has(other)).length;
    const synergy = () => {
      switch (property.kind) {
        case "station":
          return 0.7 + 0.25 * held(STATION_TILES);
        case "utility":
          return 0.6 + 0.2 * held(UTILITY_TILES);
        case "street": {
          const missing = controlSize(game, property.region) - held(regionTiles(property.region));
          return missing <= 0 ? 2.2 : missing === 1 ? 1.25 : 1;
        }
      }
    };
    const redemption = deedAt(game, tile)?.mortgaged ? redeemCost(tile) : 0;
    return sum + property.price * synergy() - redemption;
  }, 0);

const gainFrom = (game: Game, id: PlayerId, added: Trade["give"], removed: Trade["give"]) => {
  const before = new Set(tilesOwnedBy(game, id));
  const after = new Set(before);
  for (const tile of removed.tiles) after.delete(tile);
  for (const tile of added.tiles) after.add(tile);
  return (
    portfolioValue(game, after) -
    portfolioValue(game, before) +
    added.cash -
    removed.cash +
    JAM_FEE * (added.passes - removed.passes)
  );
};

const acceptsTrade = (game: Game, trade: Omit<Trade, "id">): boolean => {
  const mine = gainFrom(game, trade.to, trade.give, trade.want);
  const theirs = gainFrom(game, trade.from, trade.want, trade.give);
  return mine >= MIN_TRADE_GAIN && mine >= theirs * FAIR_SHARE;
};

const valueOf = (game: Game, player: Player, tile: number): number => {
  const gain = (id: PlayerId) => {
    const owned = tilesOwnedBy(game, id);
    return portfolioValue(game, new Set([...owned, tile])) - portfolioValue(game, new Set(owned));
  };
  const rivals = activePlayers(game).filter((other) => other.id !== player.id);
  return Math.max(gain(player.id), ...rivals.map((rival) => gain(rival.id) * 0.6));
};

const maxBid = (game: Game, player: Player, tile: number): number => {
  const temperament = 0.75 + ((tile * 7 + game.players.indexOf(player) * 13) % 10) / 20;
  const budget = player.cash - reserveOf(game) / 2;
  const bid = Math.min(valueOf(game, player, tile) * temperament, budget);
  return Math.floor(bid / MIN_BID) * MIN_BID;
};

const auctionMove = (game: Game, player: Player): Action | undefined => {
  const { phase } = game;
  if (phase._tag === "SealedAuction") {
    if (phase.bids.some((bid) => bid.player === player.id)) return undefined;
    const amount = maxBid(game, player, phase.tile);
    return amount >= MIN_BID ? { _tag: "Bid", amount } : { _tag: "PassBid" };
  }
  if (phase._tag !== "Auction") return undefined;
  if (phase.bidder === player.id || phase.passed.includes(player.id)) return undefined;
  const limit = maxBid(game, player, phase.tile);
  const raise = Math.max(MIN_BID, Math.floor((limit - phase.bid) / 40) * MIN_BID);
  const amount = phase.bid + raise;
  return amount <= limit ? { _tag: "Bid", amount } : { _tag: "PassBid" };
};

const tollMove = (game: Game, player: Player): Action | undefined => {
  const { phase, turn } = game;
  if (phase._tag !== "Toll") return undefined;
  if (phase.collectable) {
    return ownerOf(game, phase.tile) === player.id ? { _tag: "CollectToll" } : undefined;
  }
  return turn.player === player.id ? { _tag: "SkipToll" } : undefined;
};

const reply = (game: Game, player: Player): Action | undefined => {
  const trade = game.trades.find((candidate) => candidate.to === player.id);
  if (!trade) return undefined;
  return acceptsTrade(game, trade)
    ? { _tag: "AcceptTrade", trade: trade.id }
    : { _tag: "CloseTrade", trade: trade.id };
};

const proposeTrade = (game: Game, player: Player): Action | undefined => {
  if (game.turn.tradeOffered) return undefined;
  const owned = tilesOwnedBy(game, player.id);
  const wanted = [...new Set(owned.flatMap((tile) => missingPiece(game, player, tile)))];
  const budget = player.cash - reserveOf(game);
  for (const tile of wanted) {
    const owner = ownerOf(game, tile);
    if (!owner) continue;
    for (const swap of [undefined, ...owned]) {
      const want = { cash: 0, tiles: [tile], passes: 0 };
      const tiles = swap === undefined ? [] : [swap];
      for (const premium of [0, 0.5, 1, 1.5, 2, 3]) {
        const cash = Math.round((propertyAt(tile)?.price ?? 0) * premium);
        const trade = {
          from: player.id,
          to: owner,
          give: { cash, tiles, passes: 0 },
          want,
        };
        const affordable = cash <= budget;
        if (!affordable || tradeError(game, trade)) continue;
        const worthIt = gainFrom(game, player.id, trade.want, trade.give) >= MIN_TRADE_GAIN;
        if (worthIt && acceptsTrade(game, trade)) {
          return { _tag: "OfferTrade", to: owner, give: trade.give, want };
        }
      }
    }
  }
  return undefined;
};

const missingPiece = (game: Game, player: Player, tile: number): ReadonlyArray<number> => {
  const property = propertyAt(tile);
  if (property?.kind !== "street") return [];
  const others = regionTiles(property.region).filter((other) => ownerOf(game, other) !== player.id);
  const held = regionTiles(property.region).length - others.length;
  return held === controlSize(game, property.region) - 1
    ? others.filter((other) => ownerOf(game, other) !== null)
    : [];
};

const improve = (game: Game, player: Player): Action | undefined => {
  const budget = player.cash - reserveOf(game);
  const owned = tilesOwnedBy(game, player.id);
  const build = owned
    .filter((tile) => !buildError(game, player, tile) && buildCost(game, tile) <= budget)
    .sort((a, b) => b - a)[0];
  if (build !== undefined) return { _tag: "Build", tile: build };
  const redeem = owned.find(
    (tile) => !redeemError(game, player, tile) && redeemCost(tile) <= budget - reserveOf(game),
  );
  return redeem === undefined ? undefined : { _tag: "Redeem", tile: redeem };
};

const isUsefulTrick = (game: Game, player: Player, use: TrickUse): boolean => {
  switch (use.trick) {
    case "swap":
      return false;
    case "takeover":
      return (
        use.tile !== null &&
        player.cash - takeoverPrice(use.tile) >= reserveOf(game) &&
        valueOf(game, player, use.tile) > takeoverPrice(use.tile)
      );
    case "cruise": {
      const destination = (player.tile + (use.steps ?? 0)) % BOARD_SIZE;
      const property = propertyAt(destination);
      return (
        property !== undefined &&
        ownerOf(game, destination) === null &&
        property.price <= player.cash - reserveOf(game)
      );
    }
    case "shield":
    case "roadblock":
    case "festival":
      return true;
  }
};

const playTrick = (game: Game, player: Player): Action | undefined => {
  if (game.turn.trickPlayed || player.jam > 0) return undefined;
  const owned = [...tilesOwnedBy(game, player.id)].sort(
    (a, b) => tollFor(game, b, AVERAGE_ROLL) - tollFor(game, a, AVERAGE_ROLL),
  );
  const rivalTiles = activePlayers(game)
    .filter((other) => other.id !== player.id)
    .flatMap((other) => tilesOwnedBy(game, other.id))
    .sort((a, b) => valueOf(game, player, b) - valueOf(game, player, a));
  const blank = { tile: null, target: null, steps: null };
  const candidates: ReadonlyArray<TrickUse> = player.tricks.flatMap(
    (trick): ReadonlyArray<TrickUse> => {
      switch (trick) {
        case "takeover":
          return rivalTiles.slice(0, 3).map((tile) => ({ ...blank, trick, tile }));
        case "festival":
        case "roadblock":
          return owned.slice(0, 1).map((tile) => ({ ...blank, trick, tile }));
        case "cruise":
          return Array.from({ length: 12 }, (_, index) => ({
            ...blank,
            trick,
            steps: 12 - index,
          }));
        case "shield":
          return [{ ...blank, trick }];
        case "swap":
        case null:
          return [];
      }
    },
  );
  const use = candidates.find(
    (candidate) => !trickError(game, player, candidate) && isUsefulTrick(game, player, candidate),
  );
  return use && { _tag: "PlayTrick", ...use };
};

const steerTo = (game: Game, player: Player, tiles: ReadonlyArray<number>): number => {
  const appeal = (tile: number) => {
    const property = propertyAt(tile);
    const owner = ownerOf(game, tile);
    if (!property || owner === player.id) return 0;
    return owner === null ? property.price : -tollFor(game, tile, AVERAGE_ROLL);
  };
  return [...tiles].sort((a, b) => appeal(b) - appeal(a))[0] ?? player.tile;
};

const turnMove = (game: Game, player: Player): Action | undefined => {
  const { phase } = game;
  switch (phase._tag) {
    case "Roll": {
      if (player.jam === 0) return playTrick(game, player) ?? { _tag: "Roll" };
      if (player.passes > 0) return { _tag: "UsePass" };
      const hasOpenLand = game.deeds.some((deed) => deed !== null && !deed.owner);
      const wantsOut = hasOpenLand && player.cash >= JAM_FEE + reserveOf(game);
      return wantsOut ? { _tag: "PayJam" } : { _tag: "Roll" };
    }
    case "Steer":
      return { _tag: "Steer", tile: steerTo(game, player, phase.tiles) };
    case "Card":
      return { _tag: "AnswerCard" };
    case "Chai": {
      const accept = tollDue(game, player, phase.tollRule) >= CHAI_WORTHY_TOLL;
      return { _tag: "AnswerChai", accept };
    }
    case "Buy": {
      const price = propertyAt(phase.tile)?.price ?? 0;
      const isBargain = valueOf(game, player, phase.tile) >= price * 1.5;
      const spare = player.cash - price;
      return spare >= (isBargain ? 0 : reserveOf(game) / 2) ? { _tag: "Buy" } : { _tag: "Decline" };
    }
    case "Manage":
      return proposeTrade(game, player) ?? improve(game, player) ?? { _tag: "EndTurn" };
    default:
      return undefined;
  }
};

const moveFor = (game: Game, player: Player): Action | undefined => {
  const { phase } = game;
  if (phase._tag === "Over") return undefined;
  if (phase._tag === "Auction" || phase._tag === "SealedAuction") return auctionMove(game, player);
  if (phase._tag === "Toll") return tollMove(game, player);
  const answer = reply(game, player);
  if (answer) return answer;
  if (phase._tag === "Debt") {
    return game.debts[0]?.debtor === player.id ? nextLiquidation(game, player.id) : undefined;
  }
  return game.turn.player === player.id ? turnMove(game, player) : undefined;
};

export const nextBotMove = (game: Game): BotMove | undefined => {
  if (game.pausedAt !== null) return undefined;
  for (const candidate of game.players) {
    if (candidate.bankrupt || !(candidate.bot || candidate.autopilot)) continue;
    const player = findPlayer(game, candidate.id);
    const action = player && moveFor(game, player);
    if (action) return { player: candidate.id, action };
  }
  return undefined;
};
