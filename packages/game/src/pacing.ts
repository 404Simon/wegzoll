import type { Game, GameEvent, PayReason } from "@wegzoll/contracts";

const PAYMENT_DURATIONS: Partial<Record<PayReason, number>> = {
  toll: 1900,
  card: 900,
  headline: 400,
};

const LONG_CARD = /^postcard-(leak|note|torrent)-/;
const BOT_THINKING_MS = 900;
const BOT_READING_MS = { short: 2500, long: 5500 } as const;

export const botDelay = ({ phase }: Game): number => {
  if (phase._tag !== "Card") return BOT_THINKING_MS;
  return LONG_CARD.test(phase.card) ? BOT_READING_MS.long : BOT_READING_MS.short;
};

const OPEN_AUCTION_SECONDS = 8;
const SEALED_AUCTION_SECONDS = 15;
const COLLECT_TOLL_SECONDS = 15;

export const phaseSeconds = ({ phase, settings }: Game): number => {
  switch (phase._tag) {
    case "Auction":
      return OPEN_AUCTION_SECONDS;
    case "SealedAuction":
      return SEALED_AUCTION_SECONDS;
    case "Toll":
      return phase.collectable ? COLLECT_TOLL_SECONDS : settings.turnSeconds;
    case "Over":
      return 0;
    default:
      return settings.turnSeconds;
  }
};

export const driveDuration = (steps: number): number => Math.min(500 + Math.abs(steps) * 270, 4600);

export const eventDuration = (event: GameEvent): number => {
  switch (event._tag) {
    case "TurnStarted":
      return 700;
    case "Rolled":
      return 2100;
    case "Drove":
      return driveDuration(event.steps);
    case "Towed":
      return 2600;
    case "Swapped":
      return 1800;
    case "RoadblockHit":
      return 700;
    case "Paid":
      return PAYMENT_DURATIONS[event.reason] ?? 1300;
    case "TollWaived":
    case "TollMissed":
      return 1600;
    case "Bought":
      return 1100;
    case "Dealt":
      return 260;
    case "AuctionStarted":
      return 500;
    case "AuctionEnded":
      return 1900;
    case "CardDrawn":
      return 2600;
    case "CardAnswered":
      return 1500;
    case "IncidentHappened":
      return 3400;
    case "ChaiAnswered":
    case "SatOut":
      return 1200;
    case "Built":
      return 800;
    case "Demolished":
      return 400;
    case "TrickDrawn":
      return 1700;
    case "TrickPlayed":
      return 1900;
    case "HeadlineChanged":
      return 2600;
    case "TollsRaised":
      return 2400;
    case "TradeAccepted":
      return 1500;
    case "JamCleared":
    case "StayedInJam":
      return 800;
    case "WentBankrupt":
      return 2400;
    case "FinalRound":
      return 2400;
    case "GameEnded":
      return 500;
    case "BidPlaced":
    case "Mortgaged":
    case "Redeemed":
    case "TradeOffered":
    case "TradeClosed":
      return 0;
  }
};

export const eventsDuration = (events: ReadonlyArray<GameEvent>): number =>
  events.reduce((sum, event) => sum + eventDuration(event), 0);
