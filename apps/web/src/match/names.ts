import type { Game, GameEvent, PlayerId } from "@wegzoll/contracts";
import { type BoardTile, HOTEL, isProperty, JAM_TILE, tileAt } from "@wegzoll/game";
import type { Dictionary } from "~/i18n/index.ts";
import { formatMoney } from "~/lib/money.ts";
import { destinationOf } from "./patch.ts";

export const tileName = (text: Dictionary, tile: BoardTile): string => {
  if (isProperty(tile)) return tile.name;
  return tile.kind === "tax" ? text.tiles[tile.tax].name : text.tiles[tile.kind].name;
};

export const placeName = (text: Dictionary, tile: number): string => tileName(text, tileAt(tile));

export const playerName = (game: Game, id: PlayerId | null): string =>
  game.players.find((player) => player.id === id)?.name ?? "";

export const payReason = (
  text: Dictionary,
  game: Game,
  event: Extract<GameEvent, { _tag: "Paid" }>,
): string => {
  const visitor = game.players.find((player) => player.id === event.from);
  return event.reason === "toll" && visitor
    ? text.log.tollAt(placeName(text, visitor.tile))
    : text.payReasons[event.reason];
};

export const describeEvent = (
  text: Dictionary,
  game: Game,
  event: GameEvent,
): string | undefined => {
  const name = (id: PlayerId | null) => playerName(game, id);
  const place = (tile: number) => placeName(text, tile);
  switch (event._tag) {
    case "Rolled":
      return text.log.rolled(name(event.player), event.dice.join(" + "));
    case "Drove": {
      const tile = destinationOf(event);
      return tile === JAM_TILE
        ? text.log.passedJam(name(event.player))
        : text.log.drove(name(event.player), place(tile));
    }
    case "Towed":
      return text.log.towed(name(event.player));
    case "Swapped":
      return text.log.swapped(name(event.player), name(event.target));
    case "RoadblockHit":
      return text.log.roadblock(name(event.player), place(event.tile));
    case "Paid": {
      const amount = formatMoney(event.amount);
      const reason = text.payReasons[event.reason];
      if (event.from === null) return text.log.received(name(event.to), amount, reason);
      if (event.to === null) return text.log.paidBank(name(event.from), amount, reason);
      return event.reason === "toll"
        ? text.log.paidToll(name(event.from), name(event.to), amount)
        : text.log.paidPlayer(name(event.from), name(event.to), amount);
    }
    case "TollWaived":
      return text.log.waived(name(event.player));
    case "TollMissed":
      return text.log.missedToll(name(event.player), place(event.tile));
    case "Bought":
      return text.log.bought(name(event.player), place(event.tile), formatMoney(event.price));
    case "AuctionEnded":
      return event.winner
        ? text.log.bought(name(event.winner), place(event.tile), formatMoney(event.amount))
        : undefined;
    case "CardDrawn":
      return text.cards[event.card];
    case "IncidentHappened":
      return text.log.incident(name(event.player), text.incidents[event.incident].title);
    case "ChaiAnswered":
      return event.accepted
        ? text.log.drankChai(name(event.player))
        : text.log.refusedChai(name(event.player));
    case "SatOut":
      return text.log.satOut(name(event.player));
    case "Built":
      return event.level === HOTEL
        ? text.log.hotel(name(event.player), place(event.tile))
        : text.log.built(name(event.player), place(event.tile));
    case "Demolished":
      return text.log.demolished(name(event.player), place(event.tile));
    case "Mortgaged":
      return text.log.mortgaged(name(event.player), place(event.tile));
    case "Redeemed":
      return text.log.redeemed(name(event.player), place(event.tile));
    case "AuctionStarted":
      return text.log.auctionStarted(place(event.tile));
    case "TrickDrawn":
      return text.log.drewTrick(name(event.player));
    case "TrickPlayed":
      return text.log.trick(name(event.player), text.tricks.items[event.trick].name);
    case "HeadlineChanged":
      return headlineText(text, event.headline).title;
    case "TradeAccepted":
      return text.log.traded(name(event.trade.from), name(event.trade.to));
    case "JamCleared":
      return text.log.freed(name(event.player));
    case "StayedInJam":
      return text.log.stuck(name(event.player));
    case "WentBankrupt":
      return event.out
        ? text.log.bankrupt(name(event.player))
        : text.log.brokeDown(name(event.player));
    default:
      return undefined;
  }
};

export const headlineText = (
  text: Dictionary,
  headline: NonNullable<Game["headline"]>,
): { readonly title: string; readonly text: string } =>
  text.headlines[headline.kind](headline.region ? text.regions[headline.region] : "");
