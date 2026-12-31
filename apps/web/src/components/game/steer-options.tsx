import {
  type BoardTile,
  diceTotal,
  isProperty,
  ownerOf,
  type Property,
  tileAt,
  tollFor,
} from "@wegzoll/game";
import { useText } from "~/i18n/index.ts";
import { placeName, playerName } from "~/match/names.ts";
import { useGame, useMe } from "~/match/store.ts";
import { Money } from "../money.tsx";

const SpaceHint = ({ space }: { readonly space: Exclude<BoardTile, Property> }) => {
  const text = useText();
  switch (space.kind) {
    case "tow":
      return <span className="text-halt">{text.signs.towed.title}</span>;
    case "tax":
      return (
        <span className="flex gap-1.5 text-halt">
          {text.payReasons.tax}
          <Money amount={space.amount} />
        </span>
      );
    case "radio":
    case "postcard":
      return text.steer.card;
    case "jam":
      return text.steer.jam;
    default:
      return null;
  }
};

const SteerHint = ({ tile }: { readonly tile: number }) => {
  const game = useGame();
  const text = useText();
  const me = useMe();
  const board = tileAt(tile);
  if (!isProperty(board)) return <SpaceHint space={board} />;
  const owner = ownerOf(game, tile);
  if (owner === game.turn.player) {
    return owner === me?.id ? text.steer.yours : text.deed.ownedBy(playerName(game, owner));
  }
  return (
    <span className={`flex gap-1.5 ${owner ? "text-halt" : ""}`}>
      {owner ? text.payReasons.toll : text.steer.buy}
      <Money amount={owner ? tollFor(game, tile, diceTotal(game)) : board.price} />
    </span>
  );
};

export const SteerOptions = ({
  tiles,
  onSteer,
}: {
  readonly tiles: ReadonlyArray<number>;
  readonly onSteer?: (tile: number) => void;
}) => {
  const text = useText();
  return (
    <div className="grid gap-2">
      {tiles.map((tile) => (
        <button
          key={tile}
          type="button"
          disabled={!onSteer}
          onClick={() => onSteer?.(tile)}
          className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-highway px-4 py-2.5 text-left leading-tight text-lg font-bold text-white shadow-[inset_0_0_0_3px_var(--color-highway),inset_0_0_0_4.5px_white] enabled:hover:brightness-110"
        >
          <span className="pt-0.5">{placeName(text, tile)}</span>
          <span className="rounded-lg bg-white px-2 pt-1 pb-0.5 text-sm text-ink empty:hidden">
            <SteerHint tile={tile} />
          </span>
        </button>
      ))}
    </div>
  );
};
