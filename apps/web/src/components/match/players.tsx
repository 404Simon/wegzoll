import type { Player } from "@wegzoll/contracts";
import { netWorth } from "@wegzoll/game";
import { Armchair, Bot, type LucideIcon, ShieldCheck, Siren, Wand } from "lucide-react";
import { useText } from "~/i18n/index.ts";
import { command, useGame, useView } from "~/match/store.ts";
import { GroupDots } from "../game/places.tsx";
import { showPlayer } from "../game/selection.ts";
import { CountingMoney, Money } from "../money.tsx";
import { NumberPlate } from "../vehicle.tsx";

const Badge = ({
  icon: Icon,
  children,
}: {
  readonly icon: LucideIcon;
  readonly children: string;
}) => (
  <span className="flex items-center gap-1 rounded bg-halt whitespace-nowrap px-1 pt-0.5 text-[11px] font-bold text-white">
    <Icon className="-mt-0.5 size-3" />
    {children}
  </span>
);

const PlayerRow = ({ player }: { readonly player: Player }) => {
  const game = useGame();
  const { seats, me, isHost } = useView();
  const text = useText();
  const isOnline = seats.find((seat) => seat.id === player.id)?.online ?? true;
  const isDrivenByBot = player.bot || player.autopilot;
  const canDelegate = isHost && !isOnline && !isDrivenByBot && !player.bankrupt;
  return (
    <li>
      <button
        type="button"
        className="block w-full text-left transition hover:brightness-95"
        onClick={() => showPlayer(player.id)}
      >
        <NumberPlate
          vehicle={player.vehicle}
          name={player.name}
          isActive={game.turn.player === player.id && game.phase._tag !== "Over"}
          isFaded={player.bankrupt || (!isOnline && player.id !== me)}
          detail={
            <span className="flex flex-wrap items-center gap-1.5">
              {isDrivenByBot && <Bot className="size-3.5" aria-label={text.lobby.bot} />}
              {player.jam > 0 && <Badge icon={Siren}>{text.tiles.jam.name}</Badge>}
              {player.sitsOut && <Badge icon={Armchair}>{text.game.sitsOut}</Badge>}
              {player.shield && (
                <ShieldCheck
                  className="size-3.5 text-highway"
                  aria-label={text.tricks.items.shield.name}
                />
              )}
              {player.tricks.length > 0 && (
                <span className="flex items-center gap-0.5" title={text.tricks.title}>
                  <Wand className="size-3" />
                  {player.tricks.length}
                </span>
              )}
              <GroupDots player={player} />
            </span>
          }
        >
          <CountingMoney amount={player.cash} className="pt-1 text-lg font-extrabold" />
        </NumberPlate>
      </button>
      {canDelegate && (
        <button
          type="button"
          onClick={() => void command({ _tag: "SetAutopilot", seat: player.id, on: true })}
          className="mt-1 w-full rounded-lg bg-paper px-3 pt-1.5 pb-1 text-left text-xs font-bold text-highway shadow-card hover:bg-highway-soft"
        >
          {text.game.letBotDrive(player.name)}
        </button>
      )}
    </li>
  );
};

export const PlayerList = ({ hasWorth = false }: { readonly hasWorth?: boolean }) => {
  const game = useGame();
  const text = useText();
  return (
    <ul className="grid gap-2">
      {game.players.map((player) => (
        <div key={player.id} className="contents">
          <PlayerRow player={player} />
          {hasWorth && !player.bankrupt && (
            <p className="-mt-1 flex justify-between px-3 text-sm font-semibold text-gravel">
              {text.game.worth}
              <Money amount={netWorth(game, player.id)} />
            </p>
          )}
        </div>
      ))}
    </ul>
  );
};
