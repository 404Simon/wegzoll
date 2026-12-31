import type { Game } from "@wegzoll/contracts";

const OPEN_AUCTION_SECONDS = 8;
const SEALED_AUCTION_SECONDS = 15;

export const phaseSeconds = (game: Game): number => {
  if (game.phase._tag === "Auction") return OPEN_AUCTION_SECONDS;
  if (game.phase._tag === "SealedAuction") return SEALED_AUCTION_SECONDS;
  return game.settings.turnSeconds;
};
