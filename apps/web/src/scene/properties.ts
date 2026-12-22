import type { Game, PlayerId } from "@wegzoll/contracts";
import { BOARD_SIZE, HOTEL, PROPERTY_TILES } from "@wegzoll/game";
import {
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { VEHICLE_COLORS } from "~/lib/palette.ts";
import { Kit } from "./kit.ts";
import { gabledHouse } from "./landmarks/details.ts";
import { ROAD_WIDTH, TILE_DEPTH, TILE_TOP, tileFrame, TILE_WIDTH } from "./layout.ts";
import { springOut, type Timeline } from "./timeline.ts";

const BAND_Z = -0.93;
const FACE_DEPTH = TILE_DEPTH - ROAD_WIDTH;

const buildHouse = (roofColor: string): Group => {
  const kit = new Kit();
  gabledHouse(
    kit,
    { width: 0.2, depth: 0.26, walls: 0.15, roof: 0.12, wallColor: "#fbf6ea", roofColor },
    {},
  );
  kit.box(0.045, 0.09, 0.01, "#6b4630", { x: -0.04, z: 0.132 });
  kit.window(0.05, 0.05, { x: 0.05, y: 0.06, z: 0.132 });
  kit.box(0.035, 0.09, 0.035, "#c9c2b2", { x: 0.05, y: 0.21, z: -0.05 });
  return kit.build();
};

const buildHotel = (roofColor: string): Group => {
  const kit = new Kit();
  kit.box(0.86, 0.36, 0.32, "#fbf6ea");
  kit.box(0.9, 0.025, 0.36, roofColor, { y: 0.36 });
  kit.box(0.4, 0.17, 0.28, "#fbf6ea", { y: 0.385 });
  kit.box(0.44, 0.025, 0.32, roofColor, { y: 0.555 });
  kit.windows(
    { width: 0.82, height: 0.24 },
    { columns: 7, rows: 2 },
    { width: 0.055, height: 0.07 },
    { y: 0.12, z: 0.162 },
  );
  kit.windows(
    { width: 0.36, height: 0.14 },
    { columns: 3, rows: 1 },
    { width: 0.055, height: 0.07 },
    { y: 0.4, z: 0.142 },
  );
  kit.box(0.16, 0.1, 0.012, "#ffe2a0", { z: 0.162, layer: "glow" });
  kit.box(0.24, 0.02, 0.1, roofColor, { y: 0.11, z: 0.2 });
  return kit.build();
};

const buildFlag = (color: string): Group => {
  const kit = new Kit();
  kit.box(TILE_WIDTH - 0.1, 0.03, 0.07, color, { z: 0.2 });
  kit.cylinder(0.012, 0.6, "#f2f3ee", { x: -0.67, z: -1.13 }, { segments: 6 });
  kit.box(0.2, 0.12, 0.012, color, { x: -0.565, y: 0.46, z: -1.13 });
  return kit.build();
};

const buildRoadblock = (): Group => {
  const kit = new Kit();
  for (const x of [-0.32, 0.32]) {
    kit.box(0.04, 0.26, 0.04, "#5b636b", { x });
    kit.box(0.06, 0.02, 0.2, "#5b636b", { x });
    kit.cylinder(0.03, 0.045, "#ffb13d", { x, y: 0.26, layer: "glow" }, { segments: 10 });
  }
  for (let stripe = 0; stripe < 8; stripe += 1) {
    kit.box(0.095, 0.1, 0.03, stripe % 2 ? "#ffffff" : "#e5202a", {
      x: -0.3325 + stripe * 0.095,
      y: 0.14,
    });
  }
  return kit.build();
};

const buildBalloons = (): Group => {
  const kit = new Kit();
  for (const [x, y, z, color] of [
    [0, 0.72, 0, "#e5403a"],
    [0.14, 0.62, 0.05, "#f5c211"],
    [-0.13, 0.6, 0.04, "#3a86dc"],
    [0.03, 0.55, 0.13, "#3a9d4c"],
  ] as const) {
    kit.ball(0.1, color, { x, y, z });
    kit.cone(0.02, 0.03, color, { x, y: y - 0.12, z }, 6);
    kit.cylinder(0.003, y - 0.12, "#e9e9e4", { x: x * 0.6, z: z * 0.6 }, { segments: 4 });
  }
  return kit.build();
};

interface Lot {
  readonly root: Group;
  readonly buildings: Group;
  readonly mortgage: Mesh;
  flag: Group | undefined;
  balloons: Group | undefined;
  owner: PlayerId | null;
  level: number;
}

export class Properties {
  readonly root = new Group();
  readonly #lots = new Map<number, Lot>();
  readonly #blocks = new Map<number, Group>();
  readonly #markers = Array.from({ length: BOARD_SIZE }, () => undefined as Mesh | undefined);
  readonly #markerMaterial = new MeshBasicMaterial({
    color: "#f7c600",
    transparent: true,
    opacity: 0.9,
  });

  constructor(private readonly timeline: Timeline) {
    const shade = new MeshStandardMaterial({
      color: "#2b3138",
      transparent: true,
      opacity: 0.66,
      roughness: 1,
    });
    for (const tile of PROPERTY_TILES) {
      const root = this.#at(tile);
      const buildings = new Group();
      buildings.position.z = BAND_Z;
      const mortgage = new Mesh(
        new PlaneGeometry(TILE_WIDTH - 0.04, FACE_DEPTH - 0.04).rotateX(-Math.PI / 2),
        shade,
      );
      mortgage.position.set(0, 0.012, -ROAD_WIDTH / 2);
      mortgage.visible = false;
      root.add(buildings, mortgage);
      this.#lots.set(tile, {
        root,
        buildings,
        mortgage,
        flag: undefined,
        balloons: undefined,
        owner: null,
        level: 0,
      });
    }
  }

  sync(game: Game): void {
    for (const [tile, lot] of this.#lots) {
      const deed = game.deeds[tile];
      if (!deed) continue;
      const owner = game.players.find((player) => player.id === deed.owner);
      const color = owner ? VEHICLE_COLORS[owner.vehicle] : "#ffffff";
      if (deed.owner !== lot.owner) {
        this.#raiseFlag(lot, owner && color);
        lot.owner = deed.owner;
        lot.level = -1;
      }
      if (deed.level !== lot.level) this.#rebuild(lot, deed.level, color);
      lot.mortgage.visible = deed.mortgaged;
      this.#festoon(lot, deed.festival);
    }
    this.#placeRoadblocks(game.roadblocks);
  }

  mark(tiles: ReadonlyArray<number>): void {
    for (let tile = 0; tile < BOARD_SIZE; tile += 1) {
      const marker = this.#markers[tile];
      if (tiles.includes(tile) && !marker) {
        const ring = new Mesh(
          new RingGeometry(0.36, 0.45, 40).rotateX(-Math.PI / 2),
          this.#markerMaterial,
        );
        const place = this.#at(tile);
        ring.position.set(0, 0.03, tile % 10 === 0 ? -0.1 : -0.12);
        place.add(ring);
        this.#markers[tile] = ring;
      }
      if (!tiles.includes(tile) && marker) {
        marker.parent?.removeFromParent();
        this.#markers[tile] = undefined;
      }
    }
  }

  advance(elapsed: number): void {
    this.#markerMaterial.opacity = 0.6 + Math.sin(elapsed * 5) * 0.35;
    for (const lot of this.#lots.values()) {
      if (lot.balloons) lot.balloons.rotation.z = Math.sin(elapsed * 1.3) * 0.07;
    }
  }

  #at(tile: number): Group {
    const { center, rotation } = tileFrame(tile);
    const group = new Group();
    group.position.set(center.x, TILE_TOP, center.z);
    group.rotation.y = rotation;
    this.root.add(group);
    return group;
  }

  #pop(group: Group, delay = 0): void {
    group.scale.setScalar(0.001);
    this.timeline.add(700, (value) => group.scale.setScalar(Math.max(0.001, value)), {
      ease: springOut,
      delay,
    });
  }

  #raiseFlag(lot: Lot, color: string | undefined): void {
    lot.flag?.removeFromParent();
    lot.flag = undefined;
    if (!color) return;
    lot.flag = buildFlag(color);
    lot.root.add(lot.flag);
    this.#pop(lot.flag);
  }

  #rebuild(lot: Lot, level: number, color: string): void {
    const before = Math.max(0, lot.level);
    lot.level = level;
    lot.buildings.clear();
    if (level === 0) return;
    if (level === HOTEL) {
      const hotel = buildHotel(color);
      lot.buildings.add(hotel);
      this.#pop(hotel);
      return;
    }
    for (let index = 0; index < level; index += 1) {
      const house = buildHouse(color);
      house.position.x = (index - 1.5) * 0.33 + 0.06;
      lot.buildings.add(house);
      if (index >= before) this.#pop(house, (index - before) * 90);
    }
  }

  #festoon(lot: Lot, isFestive: boolean): void {
    if (isFestive === (lot.balloons !== undefined)) return;
    lot.balloons?.removeFromParent();
    lot.balloons = isFestive ? buildBalloons() : undefined;
    if (!lot.balloons) return;
    lot.balloons.position.set(0.52, 0, -0.4);
    lot.root.add(lot.balloons);
    this.#pop(lot.balloons);
  }

  #placeRoadblocks(tiles: ReadonlyArray<number>): void {
    for (const [tile, block] of this.#blocks) {
      if (tiles.includes(tile)) continue;
      block.removeFromParent();
      this.#blocks.delete(tile);
    }
    for (const tile of tiles) {
      if (this.#blocks.has(tile)) continue;
      const place = this.#at(tile);
      const block = buildRoadblock();
      block.position.set(-0.5, 0, TILE_DEPTH / 2 - ROAD_WIDTH / 2);
      block.rotation.y = Math.PI / 2;
      place.add(block);
      this.#pop(block);
      this.#blocks.set(tile, place);
    }
  }
}
