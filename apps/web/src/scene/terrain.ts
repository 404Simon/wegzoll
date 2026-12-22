import type { Region } from "@wegzoll/contracts";
import { regionTiles } from "@wegzoll/game";
import {
  BufferAttribute,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
} from "three";
import { Kit } from "./kit.ts";
import { cypress, palm, pine, tree } from "./landmarks/details.ts";
import { gardenAt, HALF_INNER, TILE_TOP } from "./layout.ts";
import { materials } from "./materials.ts";

export const PLAZA_RADIUS = 2.1;
export const GROUND = TILE_TOP - 0.02;
const GARDEN_DEPTH = 1.5;
const RESOLUTION = 110;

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

interface Landscape {
  readonly low: string;
  readonly high: string;
  readonly relief: number;
  readonly plant: (kit: Kit, x: number, y: number, z: number, size: number) => void;
}

const LANDSCAPES: Readonly<Record<Region, Landscape>> = {
  rome: {
    low: "#b9b05c",
    high: "#c9a864",
    relief: 0.5,
    plant: (kit, x, y, z, size) => cypress(kit, { x, y, z }, size * 1.25),
  },
  benelux: {
    low: "#83b957",
    high: "#94c561",
    relief: 0.06,
    plant: (kit, x, y, z, size) => tree(kit, { x, y, z }, size, "#6fae4c"),
  },
  swabia: {
    low: "#6fa04c",
    high: "#4f7d43",
    relief: 0.75,
    plant: (kit, x, y, z, size) => pine(kit, { x, y, z }, size * 1.15, "#2c5f42"),
  },
  syria: {
    low: "#dcbf86",
    high: "#c79a62",
    relief: 0.42,
    plant: (kit, x, y, z, size) => palm(kit, { x, y, z }, size),
  },
  bavaria: {
    low: "#76ad50",
    high: "#8b9187",
    relief: 1.45,
    plant: (kit, x, y, z, size) => pine(kit, { x, y, z }, size * 1.05, "#35704a"),
  },
  france: {
    low: "#97bd58",
    high: "#b4b25f",
    relief: 0.35,
    plant: (kit, x, y, z, size) => tree(kit, { x, y, z }, size, "#7fa849"),
  },
  uk: {
    low: "#6ea651",
    high: "#7d8f58",
    relief: 0.6,
    plant: (kit, x, y, z, size) => tree(kit, { x, y, z }, size, "#588f43"),
  },
  norway: {
    low: "#6f9a60",
    high: "#7f8a92",
    relief: 1.8,
    plant: (kit, x, y, z, size) => pine(kit, { x, y, z }, size, "#2f6651"),
  },
};

const hash = (x: number, z: number): number => {
  const value = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const smooth = (value: number): number => value * value * (3 - 2 * value);
const ramp = (from: number, to: number, value: number): number =>
  smooth(Math.min(1, Math.max(0, (value - from) / (to - from))));

const noise = (x: number, z: number): number => {
  const [cellX, cellZ] = [Math.floor(x), Math.floor(z)];
  const [fx, fz] = [smooth(x - cellX), smooth(z - cellZ)];
  const near = hash(cellX, cellZ) * (1 - fx) + hash(cellX + 1, cellZ) * fx;
  const far = hash(cellX, cellZ + 1) * (1 - fx) + hash(cellX + 1, cellZ + 1) * fx;
  return near * (1 - fz) + far * fz;
};

const CENTERS = REGIONS.map((region) => {
  const tiles = regionTiles(region);
  const sum = tiles.reduce((total, tile) => total.add(gardenAt(tile, 3).center), new Vector3());
  return { region, center: sum.divideScalar(tiles.length) };
});

const regionWeights = (x: number, z: number): ReadonlyArray<readonly [Region, number]> => {
  const wobble = (noise(x * 1.3 + 9, z * 1.3) - 0.5) * 1.1;
  const raw = CENTERS.map(({ region, center }) => {
    const distance = Math.hypot(x - center.x + wobble, z - center.z - wobble);
    return [region, 1 / (distance + 0.15) ** 7] as const;
  });
  const total = raw.reduce((sum, [, weight]) => sum + weight, 0);
  return raw.map(([region, weight]) => [region, weight / total] as const);
};

const riverDistance = (x: number, z: number): number => {
  const bend = Math.sin(z * 0.72 + 0.6) * 1.05 + 3.15;
  return Math.abs(x - bend);
};

const openness = (x: number, z: number): number => {
  const inset = HALF_INNER - Math.max(Math.abs(x), Math.abs(z));
  const awayFromGardens = ramp(GARDEN_DEPTH - 0.25, GARDEN_DEPTH + 0.75, inset);
  const awayFromPlaza = ramp(PLAZA_RADIUS + 0.1, PLAZA_RADIUS + 1.1, Math.hypot(x, z));
  return awayFromGardens * awayFromPlaza;
};

export const heightAt = (x: number, z: number): number => {
  const relief = regionWeights(x, z).reduce(
    (sum, [region, weight]) => sum + LANDSCAPES[region].relief * weight,
    0,
  );
  const ridge = 1 - Math.abs(noise(x * 0.95, z * 0.95) * 2 - 1);
  const detail = noise(x * 2.6 + 5, z * 2.6 + 3);
  const hills = relief * (ridge ** 1.6 * 0.95 + detail * 0.22);
  const river = 1 - ramp(0.16, 0.62, riverDistance(x, z));
  const open = openness(x, z);
  return hills * open * (1 - river) - 0.12 * river * ramp(0, 0.4, open);
};

const buildGround = (): Mesh => {
  const size = HALF_INNER * 2;
  const geometry = new PlaneGeometry(size, size, RESOLUTION, RESOLUTION)
    .rotateX(-Math.PI / 2)
    .toNonIndexed();
  const position = geometry.getAttribute("position");
  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const z = position.getZ(index);
    position.setY(index, heightAt(x, z));
  }
  const colors = new Float32Array(position.count * 3);
  const color = new Color();
  const layer = new Color();
  const snow = new Color("#f7fafb");
  const sand = new Color("#d9c795");
  for (let face = 0; face < position.count; face += 3) {
    const x = (position.getX(face) + position.getX(face + 1) + position.getX(face + 2)) / 3;
    const y = (position.getY(face) + position.getY(face + 1) + position.getY(face + 2)) / 3;
    const z = (position.getZ(face) + position.getZ(face + 1) + position.getZ(face + 2)) / 3;
    color.setRGB(0, 0, 0);
    let relief = 0;
    for (const [region, weight] of regionWeights(x, z)) {
      const { low, high, relief: height } = LANDSCAPES[region];
      relief += height * weight;
      layer.set(low).lerp(new Color(high), ramp(0.2, 0.8, y));
      color.r += layer.r * weight;
      color.g += layer.g * weight;
      color.b += layer.b * weight;
    }
    if (relief > 1) color.lerp(snow, ramp(0.82, 1.05, y + hash(x, z) * 0.12));
    if (riverDistance(x, z) < 0.42) color.lerp(sand, 0.55);
    color.offsetHSL(0, 0, (hash(x * 3, z * 3) - 0.5) * 0.035);
    for (let corner = 0; corner < 3; corner += 1) color.toArray(colors, (face + corner) * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const ground = new Mesh(
    geometry,
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }),
  );
  ground.receiveShadow = true;
  ground.castShadow = true;
  return ground;
};

const buildPlants = (): Group => {
  const kit = new Kit();
  for (let index = 0; index < 760; index += 1) {
    const x = (hash(index, 1.3) * 2 - 1) * (HALF_INNER - 0.2);
    const z = (hash(index, 7.7) * 2 - 1) * (HALF_INNER - 0.2);
    const isOpen = openness(x, z) > 0.4 && riverDistance(x, z) > 0.55;
    const y = heightAt(x, z);
    if (!isOpen || y > 0.72 || noise(x * 1.1 + 40, z * 1.1) < 0.44) continue;
    const [region] = regionWeights(x, z).reduce((best, next) => (next[1] > best[1] ? next : best));
    LANDSCAPES[region].plant(kit, x, y - 0.02, z, 0.75 + hash(index, 3.1) * 0.55);
  }
  return kit.build();
};

const buildWater = (): Mesh => {
  const geometry = new PlaneGeometry(HALF_INNER * 2, HALF_INNER * 2).rotateX(-Math.PI / 2);
  const color = new Color("#4aa3bf");
  const colors = new Float32Array(geometry.getAttribute("position").count * 3);
  for (let index = 0; index < colors.length; index += 3) color.toArray(colors, index);
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  const water = new Mesh(geometry, materials.water);
  water.position.y = -0.055;
  water.receiveShadow = true;
  return water;
};

export const buildTerrain = (): Group => {
  const terrain = new Group();
  terrain.add(buildGround(), buildWater(), buildPlants());
  terrain.position.y = GROUND;
  return terrain;
};
