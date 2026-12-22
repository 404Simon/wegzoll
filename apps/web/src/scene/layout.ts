import { BOARD_SIZE } from "@wegzoll/game";
import { MathUtils, Vector3 } from "three";

export const TILE_WIDTH = 1.5;
export const TILE_DEPTH = 2.4;
export const ROAD_WIDTH = 0.95;
export const HALF_BOARD = (9 * TILE_WIDTH) / 2 + TILE_DEPTH;
export const HALF_INNER = HALF_BOARD - TILE_DEPTH;
export const TILE_TOP = 0.12;
export const ROAD_TOP = TILE_TOP + 0.012;

const ROAD_LINE = HALF_BOARD - ROAD_WIDTH / 2;
const CORNER_RADIUS = 1.25;
const STRAIGHT = 2 * (ROAD_LINE - CORNER_RADIUS);
const ARC = (Math.PI * CORNER_RADIUS) / 2;
const SIDE = STRAIGHT + ARC;

export const LAP = 4 * SIDE;

export interface TileFrame {
  readonly center: Vector3;
  readonly rotation: number;
  readonly width: number;
  readonly isCorner: boolean;
}

const SIDE_ROTATIONS = [0, -Math.PI / 2, Math.PI, Math.PI / 2] as const;

export const sideRotation = (tile: number): number => SIDE_ROTATIONS[Math.floor(tile / 10)] ?? 0;

const UP = new Vector3(0, 1, 0);

const alongSide = (index: number): number =>
  index === 0 ? HALF_BOARD - TILE_DEPTH / 2 : (5 - index) * TILE_WIDTH;

export const tileFrame = (tile: number): TileFrame => {
  const index = tile % 10;
  const rotation = sideRotation(tile);
  const center = new Vector3(alongSide(index), 0, HALF_BOARD - TILE_DEPTH / 2);
  return {
    center: center.applyAxisAngle(UP, rotation),
    rotation,
    width: index === 0 ? TILE_DEPTH : TILE_WIDTH,
    isCorner: index === 0,
  };
};

const GARDEN_OFFSETS = [0, 1.36, 2.72, 4, 5.2] as const;
const GARDEN_SCALES = [0.95, 0.95, 0.93, 0.88, 0.8] as const;
const GARDEN_DEPTH = 1.42;

export interface Garden {
  readonly center: Vector3;
  readonly scale: number;
}

export const gardenAt = (tile: number, depth = GARDEN_DEPTH): Garden => {
  const offset = 5 - (tile % 10);
  const scale = GARDEN_SCALES[Math.abs(offset)] ?? 1;
  const along = Math.sign(offset) * (GARDEN_OFFSETS[Math.abs(offset)] ?? 0);
  const center = new Vector3(along, 0, HALF_INNER - (depth * scale) / 2);
  return { center: center.applyAxisAngle(UP, sideRotation(tile)), scale };
};

export const distanceOfTile = (tile: number): number => {
  const side = Math.floor(tile / 10);
  const index = tile % 10;
  if (index === 0) return side * SIDE - ARC / 2;
  return side * SIDE + (ROAD_LINE - CORNER_RADIUS - alongSide(index));
};

export const distanceBetween = (from: number, steps: number): number => {
  const target = from + steps;
  const laps = Math.floor(target / BOARD_SIZE);
  const landed = ((target % BOARD_SIZE) + BOARD_SIZE) % BOARD_SIZE;
  return distanceOfTile(landed) + laps * LAP - distanceOfTile(from);
};

export interface RoadPoint {
  readonly position: Vector3;
  readonly heading: number;
  readonly curvature: number;
}

export const roadAt = (distance: number, lane: number): RoadPoint => {
  const wrapped = MathUtils.euclideanModulo(distance, LAP);
  const side = Math.floor(wrapped / SIDE);
  const along = wrapped - side * SIDE;
  const rotation = SIDE_ROTATIONS[side] ?? 0;
  const reach = ROAD_LINE - CORNER_RADIUS;
  if (along <= STRAIGHT) {
    const position = new Vector3(reach - along, 0, ROAD_LINE + lane);
    return {
      position: position.applyAxisAngle(UP, rotation),
      heading: rotation - Math.PI / 2,
      curvature: 0,
    };
  }
  const turn = (along - STRAIGHT) / CORNER_RADIUS;
  const radius = CORNER_RADIUS + lane;
  const position = new Vector3(
    -reach - Math.sin(turn) * radius,
    0,
    reach + Math.cos(turn) * radius,
  );
  return {
    position: position.applyAxisAngle(UP, rotation),
    heading: rotation - Math.PI / 2 - turn,
    curvature: 1 / radius,
  };
};
