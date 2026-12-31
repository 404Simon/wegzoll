import type { Deed, Game, GameEvent, Player, PlayerId } from "@wegzoll/contracts";
import { BOARD_SIZE, JAM_TILE } from "@wegzoll/game";

const withPlayer = (
  game: Game,
  id: PlayerId | null,
  change: (player: Player) => Partial<Player>,
): Game => ({
  ...game,
  players: game.players.map((player) =>
    player.id === id ? { ...player, ...change(player) } : player,
  ),
});

const withDeed = (game: Game, tile: number, change: Partial<Deed>): Game => ({
  ...game,
  deeds: game.deeds.map((deed, index) => (deed && index === tile ? { ...deed, ...change } : deed)),
});

const earn = (game: Game, id: PlayerId | null, amount: number): Game =>
  withPlayer(game, id, (player) => ({ cash: player.cash + amount }));

export const destinationOf = ({ from, steps }: Extract<GameEvent, { _tag: "Drove" }>): number =>
  (from + steps + BOARD_SIZE) % BOARD_SIZE;

export const patchGame = (game: Game, event: GameEvent): Game => {
  switch (event._tag) {
    case "TurnStarted":
      return {
        ...game,
        round: event.round,
        turn: { ...game.turn, player: event.player, dice: null },
        phase: { _tag: "Roll" },
      };
    case "Rolled":
      return { ...game, turn: { ...game.turn, dice: event.dice } };
    case "Drove":
      return withPlayer(game, event.player, () => ({ tile: destinationOf(event) }));
    case "Towed":
      return withPlayer(game, event.player, () => ({ tile: JAM_TILE, jam: 1 }));
    case "Swapped":
      return withPlayer(
        withPlayer(game, event.player, () => ({ tile: event.to })),
        event.target,
        () => ({ tile: event.from }),
      );
    case "RoadblockHit":
      return { ...game, roadblocks: game.roadblocks.filter((tile) => tile !== event.tile) };
    case "Paid":
      return earn(earn(game, event.from, -event.amount), event.to, event.amount);
    case "ChaiAnswered":
      return event.accepted
        ? withPlayer(game, event.player, () => ({ shield: true, sitsOut: true }))
        : game;
    case "SatOut":
      return withPlayer(game, event.player, () => ({ sitsOut: false }));
    case "TollWaived":
      return withPlayer(game, event.player, () => ({ shield: false }));
    case "Bought":
      return earn(withDeed(game, event.tile, { owner: event.player }), event.player, -event.price);
    case "Dealt":
      return withDeed(game, event.tile, { owner: event.player });
    case "AuctionEnded":
      return event.winner
        ? earn(withDeed(game, event.tile, { owner: event.winner }), event.winner, -event.amount)
        : game;
    case "Built":
    case "Demolished":
      return withDeed(game, event.tile, { level: event.level });
    case "Mortgaged":
      return withDeed(game, event.tile, { mortgaged: true });
    case "Redeemed":
      return withDeed(game, event.tile, { mortgaged: false });
    case "HeadlineChanged":
      return { ...game, headline: event.headline };
    case "TollsRaised":
      return { ...game, tollFactor: event.factor };
    case "FinalRound":
      return { ...game, finalRound: true };
    case "JamCleared":
      return withPlayer(game, event.player, () => ({ jam: 0 }));
    default:
      return game;
  }
};
