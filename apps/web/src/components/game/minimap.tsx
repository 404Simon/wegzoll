import type { Game, GameEvent, Player, PlayerId } from "@wegzoll/contracts";
import {
  BOARD,
  BOARD_SIZE,
  deedAt,
  diceTotal,
  findPlayer,
  HOTEL,
  isProperty,
  JAM_TILE,
  propertyAt,
  tollFor,
} from "@wegzoll/game";
import { CircleParking, Flag, type LucideIcon, TrafficCone, Truck } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { type Dictionary, useText } from "~/i18n/index.ts";
import { VEHICLE_COLORS } from "~/lib/palette.ts";
import { placeName } from "~/match/names.ts";
import { formatMoney } from "~/lib/money.ts";
import { onSceneEvent, useGame } from "~/match/store.ts";
import { VehiclePortrait } from "../vehicle.tsx";
import { bandColor, PlacePortrait } from "./deed.tsx";
import { showDeed } from "./selection.ts";

type Point = readonly [x: number, y: number];

const HALF_BOARD = 150;
const HALF_INNER = 99;
const ROAD_WIDTH = 21;
const FACE_DEPTH = HALF_BOARD - HALF_INNER - ROAD_WIDTH;
const TILE_WIDTH = 22;
const BAND_DEPTH = 5;
const ROAD_LINE = HALF_BOARD - ROAD_WIDTH / 2;
const CORNER_LINE = 126;
const CAR_RADIUS = 10.5;
const CORNER_COLUMNS = 3;
const CORNER_GAP = 15;
const LANE_GAP = 9;

const CORNER_ICONS: Readonly<Record<number, LucideIcon>> = {
  0: Flag,
  10: TrafficCone,
  20: CircleParking,
  30: Truck,
};

const HOUSE_SPOTS: ReadonlyArray<ReadonlyArray<Point>> = [
  [],
  [[0, 0]],
  [
    [-5, 0],
    [5, 0],
  ],
  [
    [0, -5],
    [-5, 5],
    [5, 5],
  ],
  [
    [-5, -5],
    [5, -5],
    [-5, 5],
    [5, 5],
  ],
];

const isCorner = (tile: number): boolean => tile % 10 === 0;

const sideAngle = (tile: number): number => Math.floor(tile / 10) * 90;

const alongSide = (tile: number): number => (5 - (tile % 10)) * TILE_WIDTH;

const turnToSide = (tile: number, [x, y]: Point): Point => {
  switch (sideAngle(tile)) {
    case 90:
      return [-y, x];
    case 180:
      return [-x, -y];
    case 270:
      return [y, -x];
    default:
      return [x, y];
  }
};

const translate = ([x, y]: Point): string => `translate(${x}px, ${y}px)`;

const roadSpot = (tile: number): string =>
  translate(
    turnToSide(tile, isCorner(tile) ? [CORNER_LINE, CORNER_LINE] : [alongSide(tile), ROAD_LINE]),
  );

const parkingOffset = (tile: number, index: number, count: number): string => {
  const columns = isCorner(tile) ? Math.min(count, CORNER_COLUMNS) : count;
  const gap = isCorner(tile) ? CORNER_GAP : Math.min(LANE_GAP, TILE_WIDTH / count);
  const column = (index % columns) - (columns - 1) / 2;
  const row = Math.floor(index / columns);
  return translate(turnToSide(tile, [column * gap, -row * CORNER_GAP]));
};

const stopsOn = (event: GameEvent, player: PlayerId): ReadonlyArray<number> => {
  switch (event._tag) {
    case "Drove":
      return event.player === player
        ? Array.from(
            { length: Math.abs(event.steps) },
            (_, step) =>
              (event.from + Math.sign(event.steps) * (step + 1) + BOARD_SIZE) % BOARD_SIZE,
          )
        : [];
    case "Towed":
      return event.player === player ? [JAM_TILE] : [];
    case "Swapped":
      if (event.player === player) return [event.to];
      return event.target === player ? [event.from] : [];
    default:
      return [];
  }
};

const Houses = ({ level }: { readonly level: number }) =>
  level === HOTEL ? (
    <g className="fill-town stroke-ink" strokeWidth={1.2} strokeLinejoin="round">
      <path d="M-7 9V-5L0-10L7-5V9Z" />
      <path d="M-3.5-3.5V-1M0-3.5V-1M3.5-3.5V-1M-3.5 1.5V4M3.5 1.5V4M0 9V3" strokeWidth={1.8} />
    </g>
  ) : (
    HOUSE_SPOTS[level]?.map(([x, y]) => (
      <path
        key={`${x} ${y}`}
        d="M0-4.6L4.6-.4H3.4V4.2H-3.4V-.4H-4.6Z"
        transform={`translate(${x} ${y})`}
        className="fill-paper stroke-ink"
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
    ))
  );

const ownerColor = (game: Game, tile: number): string | undefined => {
  const owner = findPlayer(game, deedAt(game, tile)?.owner ?? null);
  return owner && VEHICLE_COLORS[owner.vehicle];
};

const MapTile = ({
  tile,
  isFocused,
  onFocus,
}: {
  readonly tile: number;
  readonly isFocused: boolean;
  readonly onFocus: (tile: number) => void;
}) => {
  const game = useGame();
  const property = propertyAt(tile);
  const deed = deedAt(game, tile);
  const CornerIcon = CORNER_ICONS[tile];
  const width = isCorner(tile) ? FACE_DEPTH : TILE_WIDTH;
  const center = isCorner(tile) ? HALF_INNER + FACE_DEPTH / 2 : alongSide(tile);
  const middle = (FACE_DEPTH + (property ? BAND_DEPTH : 0)) / 2;
  const angle = sideAngle(tile);
  return (
    <g
      transform={`rotate(${angle}) translate(${center} ${HALF_INNER})`}
      className="cursor-pointer"
      onPointerEnter={() => onFocus(tile)}
      onClick={() => showDeed(tile)}
    >
      <rect
        x={-width / 2 + 0.5}
        y={0.5}
        width={width - 1}
        height={FACE_DEPTH - 1}
        rx={2.5}
        className="transition-[fill] duration-500"
        fill={ownerColor(game, tile) ?? (property ? "var(--color-paper)" : "var(--color-verge)")}
        fillOpacity={deed?.mortgaged ? 0.35 : 1}
      />
      {property && (
        <rect
          x={-width / 2 + 2}
          y={2}
          width={width - 4}
          height={BAND_DEPTH}
          rx={1.5}
          fill={bandColor(property)}
          className="stroke-paper"
          strokeWidth={1}
        />
      )}
      <g transform={`translate(0 ${middle}) rotate(${-angle})`}>
        {CornerIcon && <CornerIcon x={-9} y={-9} size={18} className="text-gravel" />}
        <Houses level={deed?.level ?? 0} />
      </g>
      {isFocused && (
        <rect
          x={-width / 2}
          width={width}
          height={FACE_DEPTH}
          rx={3}
          className="pointer-events-none fill-none stroke-ink"
          strokeWidth={2}
        />
      )}
    </g>
  );
};

const Car = ({
  player,
  isActive,
  offset,
}: {
  readonly player: Player;
  readonly isActive: boolean;
  readonly offset: string;
}) => {
  const car = useRef<SVGGElement>(null);
  const { id, tile, vehicle } = player;
  useLayoutEffect(() => {
    let trip: Animation | undefined;
    const unsubscribe = onSceneEvent((event, duration) => {
      const stops = stopsOn(event, id);
      if (stops.length === 0) return;
      trip = car.current?.animate(
        [tile, ...stops].map((stop) => ({ transform: roadSpot(stop) })),
        { duration, easing: "ease-in-out", fill: "forwards" },
      );
    });
    return () => {
      unsubscribe();
      trip?.cancel();
    };
  }, [id, tile]);
  return (
    <g ref={car} style={{ transform: roadSpot(tile) }}>
      <g className="transition-transform duration-300" style={{ transform: offset }}>
        {isActive && (
          <circle
            r={CAR_RADIUS + 2.5}
            className="animate-pulse fill-none stroke-town"
            strokeWidth={4}
          />
        )}
        <circle r={CAR_RADIUS} fill="white" stroke={VEHICLE_COLORS[vehicle]} strokeWidth={2.5} />
        <image
          href={`/portraits/vehicles/${vehicle}.webp`}
          x={-CAR_RADIUS}
          y={-CAR_RADIUS}
          width={CAR_RADIUS * 2}
          height={CAR_RADIUS * 2}
        />
      </g>
    </g>
  );
};

const Cars = () => {
  const game = useGame();
  const drivers = game.players.filter((player) => !player.bankrupt);
  return (
    <g className="pointer-events-none">
      {drivers.map((player) => {
        const parked = drivers.filter(({ tile }) => tile === player.tile);
        return (
          <Car
            key={player.id}
            player={player}
            isActive={game.turn.player === player.id && game.phase._tag !== "Over"}
            offset={parkingOffset(player.tile, parked.indexOf(player), parked.length)}
          />
        );
      })}
    </g>
  );
};

const tollLine = (text: Dictionary, game: Game, tile: number): string => {
  const property = propertyAt(tile);
  const deed = deedAt(game, tile);
  if (!property || !deed) return "";
  if (!deed.owner) return `${text.deed.price} ${formatMoney(property.price)}`;
  if (deed.mortgaged) return text.deed.mortgaged;
  const buildings = deed.level === HOTEL ? text.deed.hotel : text.deed.houses(deed.level);
  const toll = `${text.deed.toll} ${formatMoney(tollFor(game, tile, diceTotal(game)))}`;
  return deed.level > 0 ? `${buildings} · ${toll}` : toll;
};

const PlaceCard = ({ tile }: { readonly tile: number }) => {
  const game = useGame();
  const text = useText();
  const deed = deedAt(game, tile);
  const owner = findPlayer(game, deed?.owner ?? null);
  return (
    <>
      {deed && <PlacePortrait tile={tile} className="min-h-0 w-full shrink" />}
      <p className="line-clamp-2 shrink-0 pt-1 text-sm font-extrabold">{placeName(text, tile)}</p>
      {deed && (
        <>
          <p className="flex max-w-full shrink-0 items-center gap-1.5 pt-1 text-xs font-bold">
            {owner && (
              <span
                className="-mt-0.5 size-2.5 shrink-0 rounded-full ring-1 ring-white"
                style={{ backgroundColor: VEHICLE_COLORS[owner.vehicle] }}
              />
            )}
            <span className="truncate">{owner?.name ?? text.deed.unowned}</span>
          </p>
          <p className="text-xs font-semibold text-ink/70">{tollLine(text, game, tile)}</p>
        </>
      )}
    </>
  );
};

const DriverCard = ({ player }: { readonly player: Player }) => {
  const text = useText();
  return (
    <>
      <VehiclePortrait vehicle={player.vehicle} className="min-h-0 w-3/5 shrink" />
      <p className="max-w-full shrink-0 truncate pt-1 text-sm font-extrabold">{player.name}</p>
      <p className="line-clamp-2 shrink-0 text-xs font-semibold text-ink/70">
        {placeName(text, player.tile)}
      </p>
    </>
  );
};

export const Minimap = () => {
  const game = useGame();
  const text = useText();
  const [hovered, setHovered] = useState<number | null>(null);
  const driver = findPlayer(game, game.turn.player);
  return (
    <section
      aria-label={text.tabs.board}
      className="relative aspect-square w-[min(100%,42vh)] rounded-3xl bg-paper p-1.5 shadow-card"
    >
      <svg
        viewBox={`${-HALF_BOARD} ${-HALF_BOARD} ${HALF_BOARD * 2} ${HALF_BOARD * 2}`}
        className="size-full overflow-visible"
        onPointerLeave={() => setHovered(null)}
      >
        <defs>
          <radialGradient id="minimap-meadow">
            <stop offset="0%" stopColor="#eef6df" />
            <stop offset="100%" stopColor="#bcd9a0" />
          </radialGradient>
        </defs>
        <rect
          x={-HALF_BOARD}
          y={-HALF_BOARD}
          width={HALF_BOARD * 2}
          height={HALF_BOARD * 2}
          rx={19}
          fill="#4a5058"
        />
        <rect
          x={-ROAD_LINE}
          y={-ROAD_LINE}
          width={ROAD_LINE * 2}
          height={ROAD_LINE * 2}
          rx={10}
          className="fill-none stroke-white/70"
          strokeWidth={1}
          strokeDasharray="5 5"
        />
        <rect
          x={-HALF_BOARD + ROAD_WIDTH - 1}
          y={-HALF_BOARD + ROAD_WIDTH - 1}
          width={(HALF_BOARD - ROAD_WIDTH + 1) * 2}
          height={(HALF_BOARD - ROAD_WIDTH + 1) * 2}
          rx={4}
          fill="#b9c1bb"
        />
        <rect
          x={-HALF_INNER}
          y={-HALF_INNER}
          width={HALF_INNER * 2}
          height={HALF_INNER * 2}
          rx={4}
          fill="url(#minimap-meadow)"
        />
        {BOARD.map((board, tile) => (
          <MapTile
            key={isProperty(board) ? board.name : `${board.kind}-${tile}`}
            tile={tile}
            isFocused={tile === hovered}
            onFocus={setHovered}
          />
        ))}
        <Cars />
      </svg>
      <div
        key={hovered ?? driver?.id}
        className="pointer-events-none absolute inset-[20%] flex flex-col items-center justify-center text-center leading-tight transition-opacity duration-200 starting:opacity-0"
      >
        {hovered === null ? driver && <DriverCard player={driver} /> : <PlaceCard tile={hovered} />}
      </div>
    </section>
  );
};
