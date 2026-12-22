import type { GameEvent } from "@wegzoll/contracts";
import { VEHICLE_COLORS } from "~/lib/palette.ts";
import { useText } from "~/i18n/index.ts";
import { describeEvent } from "~/match/names.ts";
import { useGame, useMatch } from "~/match/store.ts";

const actorOf = (event: GameEvent): string | null => {
  if ("player" in event) return event.player;
  if (event._tag === "Paid") return event.from ?? event.to;
  if (event._tag === "AuctionEnded") return event.winner;
  if (event._tag === "TradeAccepted") return event.trade.from;
  return null;
};

export const News = ({ limit }: { readonly limit: number }) => {
  const game = useGame();
  const log = useMatch((state) => state.log);
  const text = useText();
  const entries = log
    .flatMap(({ id, event }) => {
      const description = describeEvent(text, game, event);
      return description ? [{ id, description, actor: actorOf(event) }] : [];
    })
    .slice(0, limit);
  return (
    <ul className="grid gap-1" aria-label={text.game.log}>
      {entries.map(({ id, description, actor }) => {
        const driver = game.players.find((player) => player.id === actor);
        return (
          <li
            key={id}
            className="flex animate-rise items-baseline gap-2 text-sm leading-snug font-medium"
          >
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{
                backgroundColor: driver ? VEHICLE_COLORS[driver.vehicle] : "var(--color-gravel)",
              }}
            />
            {description}
          </li>
        );
      })}
    </ul>
  );
};
