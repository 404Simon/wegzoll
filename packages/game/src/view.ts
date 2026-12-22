import type { Game, GameEvent, PlayerId } from "@wegzoll/contracts";

export const viewFor = (game: Game, viewer: PlayerId | null): Game => ({
  ...game,
  secrets: null,
  players: game.players.map((player) =>
    player.id === viewer ? player : { ...player, tricks: player.tricks.map(() => null) },
  ),
  trades: game.trades.filter((trade) => trade.from === viewer || trade.to === viewer),
  phase:
    game.phase._tag === "SealedAuction"
      ? {
          ...game.phase,
          bids: game.phase.bids.map((bid) =>
            bid.player === viewer ? bid : { ...bid, amount: null },
          ),
        }
      : game.phase,
});

export const eventsFor = (
  events: ReadonlyArray<GameEvent>,
  viewer: PlayerId | null,
): ReadonlyArray<GameEvent> =>
  events.flatMap((event): ReadonlyArray<GameEvent> => {
    switch (event._tag) {
      case "TrickDrawn":
        return [event.player === viewer ? event : { ...event, trick: null }];
      case "TradeOffered":
      case "TradeClosed":
        return event.trade.from === viewer || event.trade.to === viewer ? [event] : [];
      default:
        return [event];
    }
  });
