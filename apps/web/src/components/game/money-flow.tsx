import type { Game, GameEvent, PlayerId } from "@wegzoll/contracts";
import { findPlayer } from "@wegzoll/game";
import { ArrowRight, Landmark } from "lucide-react";
import type { Dictionary } from "~/i18n/index.ts";
import { payReason } from "~/match/names.ts";
import { Money } from "../money.tsx";
import { VehiclePortrait } from "../vehicle.tsx";

const Party = ({
  game,
  id,
  text,
}: {
  readonly game: Game;
  readonly id: PlayerId | null;
  readonly text: Dictionary;
}) => {
  const player = findPlayer(game, id);
  return (
    <span className="grid w-22 min-w-0 justify-items-center">
      {player ? (
        <VehiclePortrait vehicle={player.vehicle} className="size-14" />
      ) : (
        <Landmark className="my-2 size-10 text-gravel" />
      )}
      <span className="w-full truncate text-center text-sm font-bold">
        {player?.name ?? text.game.bank}
      </span>
    </span>
  );
};

export const MoneyFlow = ({
  event,
  game,
  text,
}: {
  readonly event: Extract<GameEvent, { _tag: "Paid" }>;
  readonly game: Game;
  readonly text: Dictionary;
}) => (
  <div className="grid animate-rise gap-0.5">
    <div className="flex items-center justify-between gap-2">
      <Party game={game} id={event.from} text={text} />
      <span className="grid shrink-0 justify-items-center">
        <Money amount={event.amount} className="pt-1 text-2xl font-extrabold" />
        <ArrowRight className="size-7 text-highway" strokeWidth={3} />
      </span>
      <Party game={game} id={event.to} text={text} />
    </div>
    <p className="text-center text-sm leading-tight font-semibold text-gravel">
      {payReason(text, game, event)}
    </p>
  </div>
);
