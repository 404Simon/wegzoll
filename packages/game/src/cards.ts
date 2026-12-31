import type { CardId, Deck, Game, PlayerId } from "@wegzoll/contracts";
import { HOTEL } from "./board.ts";
import { activePlayers, levelOf, tilesOwnedBy } from "./queries.ts";

export type CardEffect =
  | { readonly kind: "cash"; readonly amount: number }
  | { readonly kind: "cashEach"; readonly amount: number }
  | { readonly kind: "goto"; readonly tile: number }
  | { readonly kind: "nearest"; readonly target: "station" | "utility" }
  | { readonly kind: "move"; readonly steps: number }
  | { readonly kind: "jam" }
  | { readonly kind: "pass" }
  | { readonly kind: "repairs"; readonly house: number; readonly hotel: number };

export const CARDS: Record<CardId, CardEffect> = {
  "radio-start": { kind: "goto", tile: 0 },
  "radio-bryggen": { kind: "goto", tile: 39 },
  "radio-bamberg": { kind: "goto", tile: 23 },
  "radio-tuebingen": { kind: "goto", tile: 13 },
  "radio-antwerp": { kind: "goto", tile: 5 },
  "radio-station-a": { kind: "nearest", target: "station" },
  "radio-station-b": { kind: "nearest", target: "station" },
  "radio-utility": { kind: "nearest", target: "utility" },
  "radio-back": { kind: "move", steps: -3 },
  "radio-jam": { kind: "jam" },
  "radio-pass": { kind: "pass" },
  "radio-speeding": { kind: "cash", amount: -15 },
  "radio-dividend": { kind: "cash", amount: 50 },
  "radio-repairs": { kind: "repairs", house: 25, hotel: 100 },
  "radio-round": { kind: "cashEach", amount: -50 },
  "radio-carpool": { kind: "cash", amount: 150 },
  "postcard-start": { kind: "goto", tile: 0 },
  "postcard-doener": { kind: "goto", tile: 11 },
  "postcard-cigkofte": { kind: "goto", tile: 21 },
  "postcard-refund": { kind: "cash", amount: 200 },
  "postcard-birthday": { kind: "cashEach", amount: 10 },
  "postcard-jam": { kind: "jam" },
  "postcard-pass": { kind: "pass" },
  "postcard-doctor": { kind: "cash", amount: -50 },
  "postcard-parking": { kind: "cash", amount: -100 },
  "postcard-photo": { kind: "cash", amount: 10 },
  "postcard-inheritance": { kind: "cash", amount: 100 },
  "postcard-facades": { kind: "repairs", house: 40, hotel: 115 },
  "postcard-paperfish": { kind: "repairs", house: 30, hotel: 90 },
  "postcard-insurance": { kind: "cash", amount: 100 },
  "postcard-flea-market": { kind: "cash", amount: 20 },
  "postcard-school": { kind: "cash", amount: -50 },
  "postcard-choir": { kind: "cashEach", amount: 20 },
  "postcard-leak-diary": { kind: "cash", amount: -40 },
  "postcard-leak-dentist": { kind: "cash", amount: -60 },
  "postcard-leak-password": { kind: "cash", amount: -80 },
  "postcard-leak-bowling": { kind: "cashEach", amount: -25 },
  "postcard-leak-lawyer": { kind: "cash", amount: -150 },
  "postcard-note-ash": { kind: "cash", amount: -90 },
  "postcard-note-joni": { kind: "cash", amount: -60 },
  "postcard-note-steppi": { kind: "cash", amount: 80 },
  "postcard-note-cardano": { kind: "cash", amount: -120 },
  "postcard-note-plastic": { kind: "cash", amount: -100 },
  "postcard-torrent-game": { kind: "cash", amount: -80 },
  "postcard-torrent-movie": { kind: "cash", amount: -40 },
  "postcard-torrent-series": { kind: "cash", amount: -100 },
  "postcard-torrent-music": { kind: "cash", amount: -70 },
};

export const cardsOf = (deck: Deck): Array<CardId> =>
  (Object.keys(CARDS) as Array<CardId>).filter((card) => card.startsWith(`${deck}-`));

export const cardBalance = (game: Game, player: PlayerId, card: CardId): number => {
  const effect = CARDS[card];
  switch (effect.kind) {
    case "cash":
      return effect.amount;
    case "cashEach":
      return effect.amount * (activePlayers(game).length - 1);
    case "repairs":
      return -tilesOwnedBy(game, player)
        .map((tile) => levelOf(game, tile))
        .reduce((sum, level) => sum + (level === HOTEL ? effect.hotel : level * effect.house), 0);
    default:
      return 0;
  }
};
