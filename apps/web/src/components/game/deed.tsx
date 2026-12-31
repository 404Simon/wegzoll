import type { Game, PlayerId } from "@wegzoll/contracts";
import {
  type BoardTile,
  buildCost,
  buildError,
  controlsRegion,
  demolishError,
  findPlayer,
  HOTEL,
  isExpress,
  isProperty,
  levelOf,
  mortgageError,
  mortgageValue,
  type Property,
  propertyAt,
  redeemCost,
  redeemError,
  tileAt,
} from "@wegzoll/game";
import { type Dictionary, useText } from "~/i18n/index.ts";
import { formatMoney } from "~/lib/money.ts";
import { REGION_COLORS, VEHICLE_COLORS } from "~/lib/palette.ts";
import { tileName } from "~/match/names.ts";
import { act, useGame, useMatch, useMe } from "~/match/store.ts";
import { Money } from "../money.tsx";
import { ConsequenceButton } from "../ui/button.tsx";
import { Dialog } from "../ui/dialog.tsx";
import { hideDeed, useSelection } from "./selection.ts";

export const bandColor = (property: Property): string => {
  switch (property.kind) {
    case "street":
      return REGION_COLORS[property.region];
    case "station":
      return "#3d454d";
    case "utility":
      return "#4d807a";
  }
};

const kindLabel = (text: Dictionary, property: Property): string => {
  switch (property.kind) {
    case "street":
      return text.regions[property.region];
    case "station":
      return text.deed.station;
    case "utility":
      return text.deed.works;
  }
};

export const PlacePortrait = ({
  tile,
  className = "",
}: {
  readonly tile: number;
  readonly className?: string;
}) => (
  <img
    src={`/portraits/places/${tile}.webp`}
    alt=""
    draggable={false}
    className={`object-contain ${className}`}
  />
);

const GROUP_ROW = -1;

const activeRow = (game: Game, tile: number, owner: PlayerId): number => {
  const property = propertyAt(tile);
  const level = levelOf(game, tile);
  const isGroupRate =
    level === 0 && property?.kind === "street" && controlsRegion(game, owner, property.region);
  return isGroupRate ? GROUP_ROW : level;
};

const tollRows = (
  text: Dictionary,
  game: Game,
  property: Property,
): ReadonlyArray<readonly [label: string, toll: string, level: number]> => {
  switch (property.kind) {
    case "street": {
      const [bare, ...built] = property.tolls;
      return [
        [text.deed.toll, formatMoney(bare), 0],
        [
          isExpress(game) ? text.deed.controlled : text.deed.group,
          formatMoney(bare * 2),
          GROUP_ROW,
        ],
        ...built.map(
          (toll, index) =>
            [
              index + 1 === HOTEL ? text.deed.hotel : text.deed.houses(index + 1),
              formatMoney(toll),
              index + 1,
            ] as const,
        ),
      ];
    }
    case "station":
      return [1, 2, 3, 4].map(
        (count) => [text.deed.stations(count), formatMoney(25 * 2 ** (count - 1)), -1] as const,
      );
    case "utility":
      return [
        [text.deed.utility(1, 4), "", -1],
        [text.deed.utility(2, 10), "", -1],
      ];
  }
};

export const DeedHero = ({ tile }: { readonly tile: number }) => {
  const property = propertyAt(tile);
  const text = useText();
  if (!property) return null;
  const color = bandColor(property);
  return (
    <div
      className="relative flex h-40 items-end overflow-hidden rounded-2xl"
      style={{ background: `linear-gradient(180deg, #cfe6f1 0%, #eef5f3 62%, ${color} 62.5%)` }}
    >
      <PlacePortrait tile={tile} className="absolute top-1 right-1 h-36 w-40 drop-shadow-lg" />
      <div className="town-sign relative m-3 max-w-[60%] px-4 pt-3 pb-2">
        <p className="text-lg leading-tight font-extrabold text-balance">{property.name}</p>
        <p className="pt-0.5 text-sm leading-tight font-semibold">{property.place}</p>
      </div>
      <span className="sr-only">{kindLabel(text, property)}</span>
    </div>
  );
};

const DeedActions = ({ tile }: { readonly tile: number }) => {
  const game = useGame();
  const me = useMe();
  const text = useText();
  const property = propertyAt(tile);
  if (!me || !property || game.deeds[tile]?.owner !== me.id) return null;
  const isMyTurn =
    game.turn.player === me.id && ["Roll", "Buy", "Manage"].includes(game.phase._tag);
  const isMyDebt = game.phase._tag === "Debt" && game.debts[0]?.debtor === me.id;
  const canManage = isMyTurn || isMyDebt;
  const tolls = property.kind === "street" ? property.tolls : [];
  const groupToll = (tolls[0] ?? 0) * 2;
  const tollAt = (level: number) => formatMoney(level === 0 ? groupToll : (tolls[level] ?? 0));
  const level = levelOf(game, tile);
  const actions = [
    {
      isPossible: isMyTurn && !buildError(game, me, tile),
      label: text.deed.build(formatMoney(buildCost(game, tile))),
      consequence: text.deed.buildText(tollAt(level + 1)),
      action: { _tag: "Build", tile },
      tone: "primary",
    },
    {
      isPossible: canManage && !demolishError(game, me, tile),
      label: text.deed.demolish(
        formatMoney(property.kind === "street" ? property.buildCost / 2 : 0),
      ),
      consequence: text.deed.demolishText(tollAt(level - 1)),
      action: { _tag: "Demolish", tile },
      tone: "quiet",
    },
    {
      isPossible: canManage && !mortgageError(game, me, tile),
      label: text.deed.mortgage(formatMoney(mortgageValue(tile))),
      consequence: text.deed.mortgageText,
      action: { _tag: "Mortgage", tile },
      tone: "quiet",
    },
    {
      isPossible: canManage && !redeemError(game, me, tile),
      label: text.deed.redeem(formatMoney(redeemCost(tile))),
      consequence: text.deed.redeemText,
      action: { _tag: "Redeem", tile },
      tone: "secondary",
    },
  ] as const;
  return (
    <div className="grid gap-2 pb-4 empty:hidden">
      {actions
        .filter((candidate) => candidate.isPossible)
        .map(({ label, consequence, action, tone }) => (
          <ConsequenceButton
            key={action._tag}
            tone={tone}
            consequence={consequence}
            onClick={() => void act(action)}
          >
            {label}
          </ConsequenceButton>
        ))}
    </div>
  );
};

const PropertyDetails = ({
  tile,
  property,
}: {
  readonly tile: number;
  readonly property: Property;
}) => {
  const game = useGame();
  const text = useText();
  const deed = game.deeds[tile];
  const owner = findPlayer(game, deed?.owner ?? null);
  const currentRow = owner && activeRow(game, tile, owner.id);
  return (
    <>
      <DeedHero tile={tile} />
      <p className="py-3 text-[15px] leading-snug text-gravel">{text.facts[tile]}</p>
      <p className="flex items-center gap-2 pb-3 text-sm font-semibold">
        <span
          className="size-3.5 rounded-full ring-1 ring-ink/30"
          style={{ backgroundColor: owner ? VEHICLE_COLORS[owner.vehicle] : "white" }}
        />
        {owner ? `${text.deed.owner}: ${owner.name}` : text.deed.unowned}
        {deed?.mortgaged && (
          <span className="rounded bg-ink px-2 pt-0.5 text-xs text-white">
            {text.deed.mortgaged}
          </span>
        )}
      </p>
      <DeedActions tile={tile} />
      <table className="w-full text-[15px]">
        <tbody>
          {tollRows(text, game, property).map(([label, toll, level]) => (
            <tr
              key={label}
              className={`border-t border-kerb ${property.kind === "street" && level === currentRow ? "bg-town/35 font-extrabold" : "font-medium"}`}
            >
              <td className="py-1.5 pl-2">{label}</td>
              <td className="py-1.5 pr-2 text-right">{toll}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="grid grid-cols-3 gap-2 pt-3 text-center text-xs font-semibold text-gravel">
        {(
          [
            [text.deed.price, property.price],
            [text.deed.buildCost, property.kind === "street" ? buildCost(game, tile) : null],
            [text.deed.mortgageValue, mortgageValue(tile)],
          ] as const
        ).map(
          ([label, amount]) =>
            amount !== null && (
              <div key={label} className="rounded-lg bg-verge px-1 pt-2 pb-1.5">
                <dt>{label}</dt>
                <dd className="pt-0.5 text-base font-extrabold text-ink">
                  <Money amount={amount} />
                </dd>
              </div>
            ),
        )}
      </dl>
    </>
  );
};

export const describeTile = (
  text: Dictionary,
  board: Exclude<BoardTile, Property>,
  pot: number,
): string => {
  if (board.kind === "tax") return text.tiles[board.tax].text;
  if (board.kind === "rest" && pot > 0) return text.tiles.rest.pot(formatMoney(pot));
  return text.tiles[board.kind].text;
};

export const DeedDialog = () => {
  const tile = useSelection((state) => state.tile);
  const text = useText();
  const board = tile === null ? undefined : tileAt(tile);
  const property = tile === null ? undefined : propertyAt(tile);
  const pot = useMatch((state) => state.game?.pot ?? 0);
  const title = board ? (property ? kindLabel(text, property) : tileName(text, board)) : "";
  return (
    <Dialog title={title} isOpen={tile !== null} onClose={hideDeed}>
      {tile !== null && property && <PropertyDetails tile={tile} property={property} />}
      {board && !isProperty(board) && (
        <p className="pb-2 text-lg leading-snug">{describeTile(text, board, pot)}</p>
      )}
    </Dialog>
  );
};
