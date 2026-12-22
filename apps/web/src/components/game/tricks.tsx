import type { Action, Player, PlayerId, Trick } from "@wegzoll/contracts";
import {
  activePlayers,
  BOARD_SIZE,
  MAX_CRUISE_STEPS,
  tileAt,
  trickError,
  type TrickUse,
} from "@wegzoll/game";
import {
  ArrowLeftRight,
  Construction,
  Gauge,
  Handshake,
  type LucideIcon,
  PartyPopper,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useText } from "~/i18n/index.ts";
import { tileName } from "~/match/names.ts";
import { act, useGame, useMatch } from "~/match/store.ts";
import { Button } from "../ui/button.tsx";
import { Dialog } from "../ui/dialog.tsx";
import { VehiclePortrait } from "../vehicle.tsx";
import { PlaceTile } from "./places.tsx";

export const TRICK_ICONS: Readonly<Record<Trick, LucideIcon>> = {
  shield: ShieldCheck,
  cruise: Gauge,
  roadblock: Construction,
  swap: ArrowLeftRight,
  takeover: Handshake,
  festival: PartyPopper,
};

const BLANK = { tile: null, target: null, steps: null } as const;
const ALL_TILES = Array.from({ length: BOARD_SIZE }, (_, tile) => tile);
const ALL_STEPS = Array.from({ length: MAX_CRUISE_STEPS }, (_, index) => index + 1);

const play = (use: TrickUse): Promise<boolean> =>
  act({ _tag: "PlayTrick", ...use } satisfies Action);

const TargetPicker = ({
  trick,
  player,
  onDone,
}: {
  readonly trick: Trick;
  readonly player: Player;
  readonly onDone: () => void;
}) => {
  const game = useGame();
  const text = useText();
  const choose = async (choice: Partial<TrickUse>) => {
    if (await play({ ...BLANK, trick, ...choice })) onDone();
  };
  const isAllowed = (choice: Partial<TrickUse>) =>
    !trickError(game, player, { ...BLANK, trick, ...choice });

  switch (trick) {
    case "shield":
      return null;
    case "cruise":
      return (
        <>
          <p className="pb-3 font-medium text-gravel">{text.tricks.chooseSteps}</p>
          <div className="grid gap-1.5">
            {ALL_STEPS.map((steps) => (
              <button
                key={steps}
                type="button"
                onClick={() => void choose({ steps })}
                className="flex min-h-11 items-center gap-3 rounded-xl bg-verge px-3 text-left font-semibold hover:bg-highway-soft"
              >
                <span className="w-7 pt-0.5 text-xl font-extrabold">{steps}</span>
                {tileName(text, tileAt((player.tile + steps) % BOARD_SIZE))}
              </button>
            ))}
          </div>
        </>
      );
    case "swap":
      return (
        <div className="grid gap-2">
          <p className="pb-1 font-medium text-gravel">{text.tricks.choosePlayer}</p>
          {activePlayers(game)
            .filter((other) => isAllowed({ target: other.id }))
            .map((other: { id: PlayerId } & Player) => (
              <button
                key={other.id}
                type="button"
                onClick={() => void choose({ target: other.id })}
                className="flex items-center gap-3 rounded-xl bg-verge px-3 py-1 text-left font-bold hover:bg-highway-soft"
              >
                <VehiclePortrait vehicle={other.vehicle} />
                <span className="grow">{other.name}</span>
                <span className="text-sm font-medium text-gravel">
                  {tileName(text, tileAt(other.tile))}
                </span>
              </button>
            ))}
        </div>
      );
    case "roadblock":
      return (
        <>
          <p className="pb-3 font-medium text-gravel">{text.tricks.chooseSpace}</p>
          <div className="grid gap-1.5">
            {ALL_TILES.map((offset) => (player.tile + offset) % BOARD_SIZE)
              .filter((tile) => isAllowed({ tile }))
              .map((tile) => (
                <button
                  key={tile}
                  type="button"
                  onClick={() => void choose({ tile })}
                  className="min-h-11 rounded-xl bg-verge px-3 text-left font-semibold hover:bg-highway-soft"
                >
                  {tileName(text, tileAt(tile))}
                </button>
              ))}
          </div>
        </>
      );
    case "takeover":
    case "festival":
      return (
        <>
          <p className="pb-3 font-medium text-gravel">{text.tricks.chooseTile}</p>
          <div className="grid grid-cols-3 gap-2">
            {ALL_TILES.filter((tile) => isAllowed({ tile })).map((tile) => (
              <PlaceTile key={tile} tile={tile} onSelect={() => void choose({ tile })} />
            ))}
          </div>
        </>
      );
  }
};

export const TrickHand = ({ player }: { readonly player: Player }) => {
  const game = useGame();
  const text = useText();
  const [open, setOpen] = useState<Trick | null>(null);
  const isSettled = useMatch((state) => state.isSettled);
  const canPlay =
    isSettled &&
    game.phase._tag === "Roll" &&
    game.turn.player === player.id &&
    !game.turn.trickPlayed &&
    player.jam === 0;
  const hand = player.tricks.filter((trick) => trick !== null);
  const start = (trick: Trick) => {
    if (trick === "shield") void play({ ...BLANK, trick });
    else setOpen(trick);
  };
  return (
    <section aria-label={text.tricks.title}>
      <h3 className="pb-2 text-sm font-bold text-gravel">{text.tricks.title}</h3>
      {hand.length === 0 ? (
        <p className="text-sm font-medium text-gravel">{text.tricks.none}</p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {hand.map((trick, index) => {
            const Icon = TRICK_ICONS[trick];
            return (
              <button
                key={`${trick}-${hand.slice(0, index).filter((other) => other === trick).length}`}
                type="button"
                disabled={!canPlay}
                title={text.tricks.items[trick].text}
                onClick={() => start(trick)}
                className="flex min-h-24 flex-col items-center justify-center gap-1.5 rounded-xl bg-highway px-1.5 py-2 text-center text-white shadow-[inset_0_0_0_3px_var(--color-highway),inset_0_0_0_4.5px_white] transition hover:brightness-110 disabled:opacity-45"
              >
                <Icon className="size-7 text-town" strokeWidth={2.4} />
                <span className="text-[13px] leading-tight font-bold">
                  {text.tricks.items[trick].name}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {canPlay && hand.length > 0 && (
        <p className="pt-2 text-xs font-medium text-gravel">{text.tricks.hint}</p>
      )}
      <Dialog
        title={open ? text.tricks.items[open].name : ""}
        isOpen={open !== null}
        onClose={() => setOpen(null)}
      >
        {open && (
          <>
            <p className="pb-3 text-lg leading-snug">{text.tricks.items[open].text}</p>
            <TargetPicker trick={open} player={player} onDone={() => setOpen(null)} />
            <Button tone="quiet" className="mt-4 w-full" onClick={() => setOpen(null)}>
              {text.tricks.cancel}
            </Button>
          </>
        )}
      </Dialog>
    </section>
  );
};
