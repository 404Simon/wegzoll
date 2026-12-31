import type { Player, Region } from "@wegzoll/contracts";
import {
  buildError,
  controlsRegion,
  deedAt,
  HOTEL,
  propertyAt,
  regionTiles,
  tilesOwnedBy,
} from "@wegzoll/game";
import { Hotel, House } from "lucide-react";
import type { ReactNode } from "react";
import { useText } from "~/i18n/index.ts";
import { useGame, useMe } from "~/match/store.ts";
import { bandColor, PlacePortrait } from "./deed.tsx";
import { showDeed } from "./selection.ts";

const Buildings = ({ level }: { readonly level: number }) => {
  if (level === 0) return null;
  return (
    <span className="absolute top-1 left-1 flex rounded-md bg-ink/85 px-1 py-0.5 text-town">
      {level === HOTEL ? (
        <Hotel className="size-3.5" />
      ) : (
        Array.from({ length: level }, (_, index) => `house-${index}`).map((id) => (
          <House key={id} className="size-3" strokeWidth={3} />
        ))
      )}
    </span>
  );
};

export const PlaceTiles = ({ children }: { readonly children: ReactNode }) => (
  <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">{children}</div>
);

export const PlaceTile = ({
  tile,
  isSelected = false,
  isBuildable = false,
  onSelect,
}: {
  readonly tile: number;
  readonly isSelected?: boolean;
  readonly isBuildable?: boolean;
  readonly onSelect: (tile: number) => void;
}) => {
  const game = useGame();
  const text = useText();
  const property = propertyAt(tile);
  const deed = deedAt(game, tile);
  if (!property || !deed) return null;
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={() => onSelect(tile)}
      className={`relative flex w-full flex-col overflow-hidden rounded-xl bg-[#e3eff3] text-left ring-1 ring-ink/15 transition hover:-translate-y-0.5 hover:shadow-card aria-pressed:ring-4 aria-pressed:ring-town ${deed.mortgaged ? "saturate-0" : ""}`}
    >
      <PlacePortrait tile={tile} className={`h-16 w-full ${deed.mortgaged ? "opacity-50" : ""}`} />
      <Buildings level={deed.level} />
      {isBuildable && (
        <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-town pt-0.5 text-sm font-extrabold ring-1 ring-ink">
          +
        </span>
      )}
      <span className="h-1.5" style={{ backgroundColor: bandColor(property) }} />
      <span
        className="grid min-h-10 items-center bg-paper px-2 pt-1 pb-0.5 text-[13px] leading-tight font-bold hyphens-auto"
        lang="de"
      >
        {property.name}
      </span>
      {deed.mortgaged && (
        <span className="absolute top-5 left-1/2 -translate-x-1/2 -rotate-6 rounded bg-ink px-2 pt-1 pb-0.5 text-[11px] font-bold whitespace-nowrap text-white">
          {text.deed.mortgaged}
        </span>
      )}
    </button>
  );
};

export const PlaceGrid = ({ player }: { readonly player: Player }) => {
  const game = useGame();
  const text = useText();
  const owned = tilesOwnedBy(game, player.id);
  const isMine = useMe()?.id === player.id;
  const isManaging = isMine && game.turn.player === player.id;
  if (owned.length === 0) {
    return (
      <p className="py-6 text-center font-medium text-gravel">
        {isMine ? text.deed.none : text.deed.noneOf(player.name)}
      </p>
    );
  }
  return (
    <PlaceTiles>
      {owned.map((tile) => (
        <PlaceTile
          key={tile}
          tile={tile}
          isBuildable={isManaging && !buildError(game, player, tile)}
          onSelect={showDeed}
        />
      ))}
    </PlaceTiles>
  );
};

const REGIONS: ReadonlyArray<Region> = [
  "rome",
  "benelux",
  "swabia",
  "syria",
  "bavaria",
  "france",
  "uk",
  "norway",
];

export const GroupDots = ({ player }: { readonly player: Player }) => {
  const game = useGame();
  const owned = tilesOwnedBy(game, player.id);
  const others = owned.filter((tile) => propertyAt(tile)?.kind !== "street").length;
  return (
    <span className="flex flex-wrap items-center gap-1" aria-hidden="true">
      {REGIONS.map((region) => {
        const tiles = regionTiles(region);
        const held = tiles.filter((tile) => owned.includes(tile));
        const first = held[0];
        const property = first === undefined ? undefined : propertyAt(first);
        if (!property) return null;
        const isComplete = controlsRegion(game, player.id, region);
        return (
          <span
            key={region}
            className={`flex gap-px rounded-sm p-0.5 ${isComplete ? "bg-ink" : ""}`}
          >
            {held.map((tile) => (
              <span
                key={tile}
                className="h-2.5 w-1.5 rounded-[2px]"
                style={{ backgroundColor: bandColor(property) }}
              />
            ))}
          </span>
        );
      })}
      {others > 0 && (
        <span className="rounded-sm bg-gravel px-1 pt-px text-[10px] leading-tight font-bold text-white">
          {others}
        </span>
      )}
    </span>
  );
};
