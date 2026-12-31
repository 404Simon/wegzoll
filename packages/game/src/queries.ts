import type {
  Deed,
  Game,
  Player,
  PlayerId,
  Region,
  RuleError,
  Standing,
  TollRule,
  Trade,
  TradeSide,
  Trick,
} from "@wegzoll/contracts";
import {
  BOARD_SIZE,
  HOTEL,
  mortgageValue,
  PROPERTY_TILES,
  propertyAt,
  redeemCost,
  regionTiles,
  STATION_TILES,
  UTILITY_TILES,
} from "./board.ts";

export const HOUSES_IN_BANK = 32;
export const HOTELS_IN_BANK = 12;
export const MAX_TRICKS = 3;
export const EXPRESS_BUILDS_PER_TURN = 2;
export const MAX_CRUISE_STEPS = 12;

export const isExpress = (game: Game): boolean => game.settings.mode === "express";

export const findPlayer = (game: Game, id: PlayerId | null): Player | undefined =>
  game.players.find((player) => player.id === id);

export const activePlayers = (game: Game): ReadonlyArray<Player> =>
  game.players.filter((player) => !player.bankrupt);

export const deedAt = (game: Game, tile: number): Deed | undefined => game.deeds[tile] ?? undefined;

export const ownerOf = (game: Game, tile: number): PlayerId | null =>
  deedAt(game, tile)?.owner ?? null;

export const levelOf = (game: Game, tile: number): number => deedAt(game, tile)?.level ?? 0;

export const tilesOwnedBy = (game: Game, player: PlayerId): ReadonlyArray<number> =>
  PROPERTY_TILES.filter((tile) => ownerOf(game, tile) === player);

export const controlSize = (game: Game, region: Region): number =>
  isExpress(game) ? 2 : regionTiles(region).length;

const ownedInRegion = (game: Game, player: PlayerId, region: Region): ReadonlyArray<number> =>
  regionTiles(region).filter((tile) => ownerOf(game, tile) === player);

export const controlsRegion = (game: Game, player: PlayerId, region: Region): boolean =>
  ownedInRegion(game, player, region).length >= controlSize(game, region);

export const nextTileAfter = (tiles: ReadonlyArray<number>, from: number): number =>
  tiles.find((tile) => tile > from) ?? tiles[0] ?? from;

export const stepsBetween = (from: number, to: number): number =>
  (to - from + BOARD_SIZE) % BOARD_SIZE || BOARD_SIZE;

export const diceTotal = ({ turn }: Game): number => (turn.dice ? turn.dice[0] + turn.dice[1] : 7);

export const tollFor = (game: Game, tile: number, pips: number): number => {
  const property = propertyAt(tile);
  const deed = deedAt(game, tile);
  if (!property || !deed?.owner || deed.mortgaged) return 0;
  const owner = deed.owner;
  const countOwned = (tiles: ReadonlyArray<number>) =>
    tiles.filter((other) => ownerOf(game, other) === owner).length;
  const base = () => {
    switch (property.kind) {
      case "station":
        return 25 * 2 ** (countOwned(STATION_TILES) - 1);
      case "utility":
        return pips * (countOwned(UTILITY_TILES) === 2 ? 10 : 4);
      case "street": {
        const toll = property.tolls[deed.level] ?? 0;
        return deed.level === 0 && controlsRegion(game, owner, property.region) ? toll * 2 : toll;
      }
    }
  };
  const inHeadline = property.kind === "street" && game.headline?.region === property.region;
  if (inHeadline && game.headline.kind === "closure") return 0;
  const doublings = Number(inHeadline) + Number(deed.festival);
  return Math.round(base() * game.tollFactor * 2 ** doublings);
};

export const tollDue = (game: Game, visitor: Player, rule: TollRule): number => {
  const owner = ownerOf(game, visitor.tile);
  if (!owner || owner === visitor.id) return 0;
  const pips = diceTotal(game);
  const toll = tollFor(game, visitor.tile, pips);
  if (toll === 0) return 0;
  if (rule === "tenfold") return Math.round(pips * 10 * game.tollFactor);
  return rule === "double" ? toll * 2 : toll;
};

export const housesLeft = (game: Game): number =>
  HOUSES_IN_BANK -
  game.deeds.reduce((sum, deed) => sum + (deed && deed.level < HOTEL ? deed.level : 0), 0);

export const hotelsLeft = (game: Game): number =>
  HOTELS_IN_BANK - game.deeds.filter((deed) => deed?.level === HOTEL).length;

export const buildCost = (game: Game, tile: number): number => {
  const property = propertyAt(tile);
  if (property?.kind !== "street") return 0;
  return game.headline?.kind === "sale" ? property.buildCost / 2 : property.buildCost;
};

export const buildError = (game: Game, player: Player, tile: number): RuleError | undefined => {
  const property = propertyAt(tile);
  const level = levelOf(game, tile);
  if (property?.kind !== "street" || level >= HOTEL) return "not-buildable";
  if (ownerOf(game, tile) !== player.id) return "not-owner";
  if (!controlsRegion(game, player.id, property.region)) return "not-buildable";
  const owned = ownedInRegion(game, player.id, property.region);
  if (owned.some((other) => deedAt(game, other)?.mortgaged)) return "not-buildable";
  if (owned.some((other) => levelOf(game, other) < level)) return "uneven-build";
  if (isExpress(game) && game.turn.builds >= EXPRESS_BUILDS_PER_TURN) return "build-limit";
  if (level === HOTEL - 1 ? hotelsLeft(game) === 0 : housesLeft(game) === 0) {
    return "no-houses-left";
  }
  return player.cash < buildCost(game, tile) ? "not-enough-cash" : undefined;
};

export const demolishError = (game: Game, player: Player, tile: number): RuleError | undefined => {
  const property = propertyAt(tile);
  const level = levelOf(game, tile);
  if (property?.kind !== "street" || level === 0) return "not-buildable";
  if (ownerOf(game, tile) !== player.id) return "not-owner";
  return regionTiles(property.region).some((other) => levelOf(game, other) > level)
    ? "uneven-build"
    : undefined;
};

const regionHasBuildings = (game: Game, tile: number): boolean => {
  const property = propertyAt(tile);
  return (
    property?.kind === "street" &&
    regionTiles(property.region).some((other) => levelOf(game, other) > 0)
  );
};

export const mortgageError = (game: Game, player: Player, tile: number): RuleError | undefined => {
  const deed = deedAt(game, tile);
  if (deed?.owner !== player.id) return "not-owner";
  if (deed.mortgaged) return "already-mortgaged";
  return regionHasBuildings(game, tile) ? "has-buildings" : undefined;
};

export const redeemError = (game: Game, player: Player, tile: number): RuleError | undefined => {
  const deed = deedAt(game, tile);
  if (deed?.owner !== player.id) return "not-owner";
  if (!deed.mortgaged) return "not-mortgaged";
  return player.cash < redeemCost(tile) ? "not-enough-cash" : undefined;
};

export const takeoverPrice = (tile: number): number => (propertyAt(tile)?.price ?? 0) * 1.5;

export interface TrickUse {
  readonly trick: Trick;
  readonly tile: number | null;
  readonly target: PlayerId | null;
  readonly steps: number | null;
}

export const trickError = (game: Game, player: Player, use: TrickUse): RuleError | undefined => {
  if (!player.tricks.includes(use.trick)) return "no-such-trick";
  switch (use.trick) {
    case "shield":
      return player.shield ? "invalid-target" : undefined;
    case "cruise":
      return use.steps !== null && use.steps >= 1 && use.steps <= MAX_CRUISE_STEPS
        ? undefined
        : "invalid-target";
    case "roadblock":
      return use.tile === null || game.roadblocks.includes(use.tile) ? "invalid-target" : undefined;
    case "swap": {
      const target = findPlayer(game, use.target);
      return !target || target.id === player.id || target.bankrupt || target.jam > 0
        ? "invalid-target"
        : undefined;
    }
    case "takeover": {
      const deed = use.tile === null ? undefined : deedAt(game, use.tile);
      if (use.tile === null || !deed?.owner || deed.owner === player.id || deed.mortgaged) {
        return "invalid-target";
      }
      if (regionHasBuildings(game, use.tile)) return "has-buildings";
      return player.cash < takeoverPrice(use.tile) ? "not-enough-cash" : undefined;
    }
    case "festival": {
      const deed = use.tile === null ? undefined : deedAt(game, use.tile);
      return deed?.owner === player.id && !deed.festival ? undefined : "invalid-target";
    }
  }
};

export const transferFee = (game: Game, tiles: ReadonlyArray<number>): number =>
  tiles
    .filter((tile) => deedAt(game, tile)?.mortgaged)
    .reduce((sum, tile) => sum + Math.ceil(mortgageValue(tile) * 0.1), 0);

export const tradeError = (
  game: Game,
  trade: Pick<Trade, "from" | "to" | "give" | "want">,
): RuleError | undefined => {
  const from = findPlayer(game, trade.from);
  const to = findPlayer(game, trade.to);
  if (!from || !to || from === to || from.bankrupt || to.bankrupt) return "invalid-target";
  const sideError = (
    side: TradeSide,
    giver: Player,
    returned: TradeSide,
  ): RuleError | undefined => {
    if (new Set(side.tiles).size !== side.tiles.length) return "invalid-target";
    if (side.tiles.some((tile) => ownerOf(game, tile) !== giver.id)) return "not-owner";
    if (side.tiles.some((tile) => regionHasBuildings(game, tile))) return "has-buildings";
    if (side.passes > giver.passes) return "no-pass";
    const cashAfter = giver.cash - side.cash + returned.cash - transferFee(game, returned.tiles);
    return side.cash > giver.cash || cashAfter < 0 ? "not-enough-cash" : undefined;
  };
  const isEmpty = (side: TradeSide) =>
    side.cash === 0 && side.tiles.length === 0 && side.passes === 0;
  if (isEmpty(trade.give) && isEmpty(trade.want)) return "invalid-target";
  return sideError(trade.give, from, trade.want) ?? sideError(trade.want, to, trade.give);
};

export const netWorth = (game: Game, player: PlayerId): number =>
  tilesOwnedBy(game, player).reduce(
    (sum, tile) => {
      const property = propertyAt(tile);
      const deed = deedAt(game, tile);
      if (!property || !deed) return sum;
      const land = deed.mortgaged ? mortgageValue(tile) : property.price;
      const buildings = property.kind === "street" ? deed.level * property.buildCost : 0;
      return sum + land + buildings;
    },
    findPlayer(game, player)?.cash ?? 0,
  );

export const standings = (game: Game): ReadonlyArray<Standing> =>
  game.players
    .map((player) => ({
      player: player.id,
      worth: player.bankrupt ? 0 : netWorth(game, player.id),
    }))
    .sort((a, b) => b.worth - a.worth);
