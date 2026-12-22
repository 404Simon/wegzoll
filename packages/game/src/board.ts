import type { Region } from "@wegzoll/contracts";

export interface Street {
  readonly kind: "street";
  readonly name: string;
  readonly place: string;
  readonly region: Region;
  readonly price: number;
  readonly buildCost: number;
  readonly tolls: readonly [number, number, number, number, number, number];
}

export interface Station {
  readonly kind: "station";
  readonly name: string;
  readonly place: string;
  readonly price: number;
}

export interface Utility {
  readonly kind: "utility";
  readonly name: string;
  readonly place: string;
  readonly price: number;
}

export type Property = Street | Station | Utility;

export type BoardTile =
  | Property
  | { readonly kind: "tax"; readonly tax: "resort" | "vignette"; readonly amount: number }
  | { readonly kind: "radio" | "postcard" | "start" | "jam" | "rest" | "tow" };

export const JAM_TILE = 10;
export const BOARD_SIZE = 40;
export const START_SALARY = 200;
export const JAM_FEE = 50;
export const HOTEL = 5;

const street = (
  region: Region,
  name: string,
  place: string,
  price: number,
  buildCost: number,
  tolls: Street["tolls"],
): Street => ({ kind: "street", region, name, place, price, buildCost, tolls });

const station = (name: string, place: string): Station => ({
  kind: "station",
  name,
  place,
  price: 200,
});

const utility = (name: string, place: string): Utility => ({
  kind: "utility",
  name,
  place,
  price: 150,
});

export const BOARD: ReadonlyArray<BoardTile> = [
  { kind: "start" },
  street("rome", "Quartiere Coppedè", "Roma", 60, 50, [2, 10, 30, 90, 160, 250]),
  { kind: "postcard" },
  street("rome", "Colosseo", "Roma", 60, 50, [4, 20, 60, 180, 320, 450]),
  { kind: "tax", tax: "resort", amount: 200 },
  station("Antwerpen-Centraal", "Antwerpen"),
  street("benelux", "Citadelle", "Dinant", 100, 50, [6, 30, 90, 270, 400, 550]),
  { kind: "radio" },
  street("benelux", "Dwarsgracht", "Giethoorn", 100, 50, [6, 30, 90, 270, 400, 550]),
  street("benelux", "Grachtengordel", "Amsterdam", 120, 50, [8, 40, 100, 300, 450, 600]),
  { kind: "jam" },
  street("swabia", "Sayni Team", "Horb am Neckar", 140, 100, [10, 50, 150, 450, 625, 750]),
  utility("Molens van Kinderdijk", "Kinderdijk"),
  street("swabia", "Neckarfront", "Tübingen", 140, 100, [10, 50, 150, 450, 625, 750]),
  street("swabia", "Burg Hohenzollern", "Bisingen", 160, 100, [12, 60, 180, 500, 700, 900]),
  station("Hejaz Station", "Damascus"),
  street("syria", "Roman Theatre", "Bosra", 180, 100, [14, 70, 200, 550, 750, 950]),
  { kind: "postcard" },
  street("syria", "Norias", "Hama", 180, 100, [14, 70, 200, 550, 750, 950]),
  street("syria", "Citadel", "Aleppo", 200, 100, [16, 80, 220, 600, 800, 1000]),
  { kind: "rest" },
  street("bavaria", "Çiğköftem", "Erlangen", 220, 150, [18, 90, 250, 700, 875, 1050]),
  { kind: "radio" },
  street("bavaria", "Altes Rathaus", "Bamberg", 220, 150, [18, 90, 250, 700, 875, 1050]),
  street("bavaria", "Kaiserburg", "Nürnberg", 240, 150, [20, 100, 300, 750, 925, 1100]),
  station("Hauptbahnhof", "Stuttgart"),
  street("france", "Petite Venise", "Colmar", 260, 150, [22, 110, 330, 800, 975, 1150]),
  street("france", "Porte d’Aval", "Étretat", 260, 150, [22, 110, 330, 800, 975, 1150]),
  utility("Walchenseekraftwerk", "Kochel am See"),
  street("france", "Tour Eiffel", "Paris", 280, 150, [24, 120, 360, 850, 1025, 1200]),
  { kind: "tow" },
  street("uk", "Portmeirion", "Gwynedd", 300, 200, [26, 130, 390, 900, 1100, 1275]),
  street("uk", "Viaduct", "Glenfinnan", 300, 200, [26, 130, 390, 900, 1100, 1275]),
  { kind: "postcard" },
  street("uk", "Tower Bridge", "London", 320, 200, [28, 150, 450, 1000, 1200, 1400]),
  station("St Pancras", "London"),
  { kind: "radio" },
  street("norway", "Rorbuer", "Reine", 350, 200, [35, 175, 500, 1100, 1300, 1500]),
  { kind: "tax", tax: "vignette", amount: 100 },
  street("norway", "Bryggen", "Bergen", 400, 200, [50, 200, 600, 1400, 1700, 2000]),
];

export const tileAt = (tile: number): BoardTile => {
  const found = BOARD[tile];
  if (!found) throw new RangeError(`No tile ${tile}`);
  return found;
};

export const isProperty = (tile: BoardTile): tile is Property =>
  tile.kind === "street" || tile.kind === "station" || tile.kind === "utility";

export const propertyAt = (tile: number): Property | undefined => {
  const found = tileAt(tile);
  return isProperty(found) ? found : undefined;
};

const tilesWhere = (matches: (tile: BoardTile) => boolean): ReadonlyArray<number> =>
  BOARD.flatMap((tile, index) => (matches(tile) ? [index] : []));

export const PROPERTY_TILES = tilesWhere(isProperty);
export const STATION_TILES = tilesWhere((tile) => tile.kind === "station");
export const UTILITY_TILES = tilesWhere((tile) => tile.kind === "utility");

const tilesOfRegion = (region: Region): ReadonlyArray<number> =>
  tilesWhere((tile) => tile.kind === "street" && tile.region === region);

const TILES_BY_REGION: Readonly<Record<Region, ReadonlyArray<number>>> = {
  rome: tilesOfRegion("rome"),
  benelux: tilesOfRegion("benelux"),
  swabia: tilesOfRegion("swabia"),
  syria: tilesOfRegion("syria"),
  bavaria: tilesOfRegion("bavaria"),
  france: tilesOfRegion("france"),
  uk: tilesOfRegion("uk"),
  norway: tilesOfRegion("norway"),
};

export const regionTiles = (region: Region): ReadonlyArray<number> => TILES_BY_REGION[region];

export const mortgageValue = (tile: number): number => (propertyAt(tile)?.price ?? 0) / 2;

export const redeemCost = (tile: number): number => Math.ceil(mortgageValue(tile) * 1.1);
