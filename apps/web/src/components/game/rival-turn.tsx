import type { Game, GameEvent, Player } from "@wegzoll/contracts";
import {
  type BoardTile,
  deedAt,
  diceTotal,
  findPlayer,
  isProperty,
  type Property,
  tileAt,
  tollFor,
} from "@wegzoll/game";
import {
  Coffee,
  Flag,
  type LucideIcon,
  Mail,
  Radio,
  ReceiptText,
  Siren,
  TrafficCone,
} from "lucide-react";
import { type Dictionary, useText } from "~/i18n/index.ts";
import { formatMoney } from "~/lib/money.ts";
import { tileName } from "~/match/names.ts";
import { destinationOf } from "~/match/patch.ts";
import { useGame, useMatch, useMe } from "~/match/store.ts";
import { Countdown } from "../countdown.tsx";
import { CountingMoney, Money } from "../money.tsx";
import { VehiclePortrait } from "../vehicle.tsx";
import { DeedHero, describeTile } from "./deed.tsx";
import { Announcement } from "./narration.tsx";
import { phaseSeconds } from "./phase-seconds.ts";
import { SteerOptions } from "./steer-options.tsx";

type Space = Exclude<BoardTile, Property>;

const SPACE_ICONS: Record<Space["kind"], LucideIcon> = {
  start: Flag,
  jam: TrafficCone,
  rest: Coffee,
  tow: Siren,
  tax: ReceiptText,
  radio: Radio,
  postcard: Mail,
};

export const MissingCash = ({ amount }: { readonly amount: number }) => {
  const text = useText();
  return (
    <p className="rounded-xl bg-halt px-4 pt-3 pb-2 text-center text-xl font-extrabold text-white">
      {text.debt.missing(formatMoney(amount))}
    </p>
  );
};

const stageTile = (event: GameEvent | undefined, driver: Player): number => {
  if (event?._tag === "Drove") return destinationOf(event);
  if (event && event._tag !== "Dealt" && "tile" in event) return event.tile ?? driver.tile;
  return driver.tile;
};

const SpaceHero = ({ space }: { readonly space: Space }) => {
  const text = useText();
  const Icon = SPACE_ICONS[space.kind];
  return (
    <div className="flex h-40 items-end justify-between rounded-2xl bg-linear-to-b from-[#cfe6f1] to-[#eef5f3] p-3">
      <p className="town-sign max-w-[60%] px-4 pt-3 pb-2 text-lg leading-tight font-extrabold">
        {tileName(text, space)}
      </p>
      <Icon className="m-3 size-24 self-center text-highway" strokeWidth={1.6} />
    </div>
  );
};

const PropertyStatus = ({
  tile,
  property,
}: {
  readonly tile: number;
  readonly property: Property;
}) => {
  const game = useGame();
  const text = useText();
  const me = useMe();
  const deed = deedAt(game, tile);
  const owner = findPlayer(game, deed?.owner ?? null);
  if (!owner) {
    return (
      <>
        <span className="grow">{text.steer.buy}</span>
        <Money amount={property.price} />
      </>
    );
  }
  const isTollKnown = property.kind !== "utility" || game.turn.dice !== null;
  return (
    <>
      <VehiclePortrait vehicle={owner.vehicle} className="-my-2 size-10" />
      <span className="min-w-0 grow truncate">
        {owner.id === me?.id ? text.steer.yours : text.deed.ownedBy(owner.name)}
      </span>
      {deed?.mortgaged && text.deed.mortgaged}
      {!deed?.mortgaged && isTollKnown && (
        <span className="flex gap-1.5">
          {text.deed.toll}
          <Money amount={tollFor(game, tile, diceTotal(game))} />
        </span>
      )}
    </>
  );
};

const describeSpace = (text: Dictionary, game: Game, space: Space, driver: Player): string =>
  space.kind === "jam" && driver.jam > 0
    ? text.jam.attempts(driver.jam)
    : describeTile(text, space, game.pot);

const Stage = ({ tile, driver }: { readonly tile: number; readonly driver: Player }) => {
  const game = useGame();
  const text = useText();
  const board = tileAt(tile);
  return (
    <>
      {isProperty(board) ? <DeedHero tile={tile} /> : <SpaceHero space={board} />}
      <div className="flex min-h-12 items-center gap-2 rounded-xl bg-verge px-4 pt-0.5 leading-tight font-bold">
        {isProperty(board) ? (
          <PropertyStatus tile={tile} property={board} />
        ) : (
          describeSpace(text, game, board, driver)
        )}
      </div>
    </>
  );
};

export const RivalTurn = ({ driver }: { readonly driver: Player }) => {
  const game = useGame();
  const event = useMatch((state) => state.current?.event);
  const isSettled = useMatch((state) => state.isSettled);
  const { phase } = game;
  const debt = isSettled && phase._tag === "Debt" ? game.debts[0] : undefined;
  return (
    <>
      <header className="flex items-center gap-3">
        <VehiclePortrait vehicle={driver.vehicle} className="-my-1 size-16" />
        <div className="min-w-0 grow">
          <h2 className="truncate pt-1 text-2xl leading-tight font-extrabold">{driver.name}</h2>
          <CountingMoney amount={driver.cash} className="font-bold text-gravel" />
        </div>
        {isSettled && <Countdown deadline={game.deadline} total={phaseSeconds(game)} />}
      </header>
      <div
        className="grid min-h-26 content-center rounded-2xl bg-highway-soft px-4 py-1"
        aria-live="polite"
      >
        <Announcement />
      </div>
      {debt && <MissingCash amount={debt.amount - driver.cash} />}
      {isSettled && phase._tag === "Steer" ? (
        <SteerOptions tiles={phase.tiles} />
      ) : (
        <Stage tile={stageTile(event, driver)} driver={driver} />
      )}
    </>
  );
};
