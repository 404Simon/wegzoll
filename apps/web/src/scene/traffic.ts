import type { Game, Player, PlayerId, Vehicle } from "@wegzoll/contracts";
import {
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from "three";
import { VEHICLE_COLORS } from "~/lib/palette.ts";
import type { Effects } from "./effects.ts";
import { Kit } from "./kit.ts";
import { distanceBetween, distanceOfTile, ROAD_TOP, roadAt } from "./layout.ts";
import { drivingEase, easeInOut, easeOut, type Timeline } from "./timeline.ts";
import { buildVehicle, type VehicleModel } from "./vehicles.ts";

const PASSING_LANE = -0.27;
const VEHICLE_SCALE = 1.22;
const PUFF_SPACING = 0.42;

interface Slot {
  readonly along: number;
  readonly lane: number;
}

const slotFor = (index: number, count: number): Slot => {
  const columns = count <= 4 ? Math.min(count, 2) : 3;
  const row = Math.floor(index / columns);
  return { along: ((index % columns) - (columns - 1) / 2) * 0.8, lane: 0.2 - row * 0.32 };
};

interface Car {
  readonly model: VehicleModel;
  readonly shield: Mesh;
  tile: number;
  distance: number;
  lane: number;
  isBusy: boolean;
}

const buildHelicopter = (): { readonly root: Group; readonly rotor: Group } => {
  const kit = new Kit();
  kit.rock(0.28, "#f7c600", { z: 0.05 }, 0.85);
  kit.rock(0.2, "#a9d3e2", { y: 0.03, z: 0.2 }, 0.85);
  kit.within({ y: 0.05, z: -0.2, rx: -Math.PI / 2 }, () => {
    kit.cylinder(0.05, 0.55, "#f7c600", {}, { top: 0.025, segments: 8 });
  });
  kit.box(0.02, 0.2, 0.1, "#1c2126", { y: 0.03, z: -0.72 });
  kit.cylinder(0.02, 0.14, "#5b636b", { y: 0.2 }, { segments: 6 });
  for (const x of [-0.16, 0.16]) {
    kit.box(0.02, 0.02, 0.5, "#5b636b", { x, y: -0.33 });
    kit.box(0.015, 0.14, 0.015, "#5b636b", { x, y: -0.31, z: 0.1 });
    kit.box(0.015, 0.14, 0.015, "#5b636b", { x, y: -0.31, z: -0.1 });
  }
  kit.cylinder(0.006, 0.72, "#33383d", { y: -0.95 }, { segments: 4 });
  const root = kit.build();
  const blades = new Kit();
  for (const ry of [0, Math.PI / 2]) blades.box(1.3, 0.012, 0.055, "#33383d", { ry });
  const rotor = blades.build();
  rotor.position.y = 0.34;
  root.add(rotor);
  root.visible = false;
  return { root, rotor };
};

export class Traffic {
  readonly root = new Group();
  readonly #cars = new Map<PlayerId, Car>();
  readonly #halo = new Mesh(
    new RingGeometry(0.42, 0.5, 48).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 }),
  );
  readonly #helicopter = buildHelicopter();
  #driving: PlayerId | undefined;
  #flying: PlayerId | undefined;
  #active: PlayerId | undefined;

  constructor(
    private readonly timeline: Timeline,
    private readonly effects: Effects,
  ) {
    this.root.add(this.#halo, this.#helicopter.root);
  }

  positionOf(player: PlayerId): Vector3 {
    return this.#cars.get(player)?.model.root.position.clone() ?? new Vector3();
  }

  heightOf(player: PlayerId): number {
    return (this.#cars.get(player)?.model.height ?? 0) * VEHICLE_SCALE;
  }

  get driving(): PlayerId | undefined {
    return this.#driving;
  }

  get active(): PlayerId | undefined {
    return this.#active;
  }

  get flying(): PlayerId | undefined {
    return this.#flying;
  }

  sync(game: Game): void {
    this.#active = game.phase._tag === "Over" ? undefined : game.turn.player;
    const present = game.players.filter((player) => !player.bankrupt);
    for (const [id, car] of this.#cars) {
      if (present.some((player) => player.id === id)) continue;
      car.model.root.removeFromParent();
      this.#cars.delete(id);
    }
    for (const player of present) {
      const car = this.#cars.get(player.id) ?? this.#enter(player.id, player.vehicle, player.tile);
      car.shield.visible = player.shield;
      if (!car.isBusy) this.#park(player, car, present);
    }
    const active = game.players.find((player) => player.id === this.#active);
    if (active) this.#halo.material.color.set(VEHICLE_COLORS[active.vehicle]);
  }

  drive(id: PlayerId, from: number, steps: number, duration: number): void {
    const car = this.#cars.get(id);
    if (!car) return;
    const start = car.distance;
    const travel = distanceBetween(from, steps) - (start - distanceOfTile(from));
    const startLane = car.lane;
    let lastPuff = 0;
    car.isBusy = true;
    this.#driving = id;
    this.timeline.add(
      duration * 0.95,
      (progress) => {
        const next = start + travel * progress;
        const merge = Math.min(1, progress * 6, (1 - progress) * 6);
        car.lane = MathUtils.lerp(startLane, PASSING_LANE, easeInOut(merge));
        const speed = Math.sin(progress * Math.PI);
        this.#move(car, next, steps < 0 ? -1 : 1, speed);
        if (Math.abs(next - start) - lastPuff > PUFF_SPACING) {
          lastPuff = Math.abs(next - start);
          this.effects.puff(this.#behind(car), 0.8 + speed * 0.5);
        }
      },
      {
        ease: drivingEase,
        done: () => {
          car.isBusy = false;
          car.tile = (from + steps + 80) % 40;
          this.#driving = undefined;
          this.#settle(car);
        },
      },
    );
  }

  tow(id: PlayerId, duration: number): void {
    const car = this.#cars.get(id);
    if (!car) return;
    const { root } = car.model;
    const start = root.position.clone();
    const goal = roadAt(distanceOfTile(10), 0.22);
    const target = goal.position.setY(ROAD_TOP);
    const { root: helicopter } = this.#helicopter;
    const lift = 2.7;
    car.isBusy = true;
    this.#flying = id;
    helicopter.visible = true;
    this.timeline.add(
      duration * 0.95,
      (progress) => {
        const flight = easeInOut(MathUtils.clamp((progress - 0.25) / 0.5, 0, 1));
        const height = lift * Math.min(1, progress * 4.5, (1 - progress) * 4.5);
        const hook = Math.max(0, height - (progress < 0.22 ? lift * (1 - progress / 0.22) : 0));
        root.position.lerpVectors(start, target, flight);
        root.position.y = ROAD_TOP + hook * (progress < 0.1 ? 0 : 1);
        root.rotation.z = Math.sin(progress * 16) * 0.12 * Math.sin(progress * Math.PI);
        helicopter.position.copy(root.position);
        helicopter.position.y = root.position.y + 1.25 + Math.max(0, 0.14 - progress) * 26;
        helicopter.position.y += Math.max(0, progress - 0.93) * 70;
        helicopter.rotation.y = Math.atan2(target.x - start.x, target.z - start.z);
        helicopter.rotation.x = 0.22 * Math.sin(flight * Math.PI);
      },
      {
        ease: (t) => t,
        done: () => {
          this.#flying = undefined;
          helicopter.visible = false;
          root.rotation.z = 0;
          car.isBusy = false;
          car.tile = 10;
          car.distance = distanceOfTile(10);
          this.#move(car, car.distance, 1, 0);
        },
      },
    );
  }

  swap(first: PlayerId, second: PlayerId, duration: number): void {
    const cars = [this.#cars.get(first), this.#cars.get(second)] as const;
    const [a, b] = cars;
    if (!a || !b) return;
    const places = [
      { tile: a.tile, distance: a.distance, lane: a.lane },
      { tile: b.tile, distance: b.distance, lane: b.lane },
    ] as const;
    for (const [index, car] of cars.entries()) {
      const goal = places[index === 0 ? 1 : 0];
      if (!car) continue;
      const start = car.model.root.position.clone();
      const target = roadAt(goal.distance, goal.lane).position.setY(ROAD_TOP);
      car.isBusy = true;
      this.timeline.add(
        duration * 0.9,
        (progress) => {
          car.model.root.position.lerpVectors(start, target, progress);
          car.model.root.position.y += Math.sin(progress * Math.PI) * (2.2 + index * 0.9);
          car.model.root.rotation.y += 0.2 * Math.sin(progress * Math.PI);
        },
        {
          ease: easeInOut,
          done: () => {
            Object.assign(car, goal, { isBusy: false });
            this.#move(car, goal.distance, 1, 0);
            this.effects.puff(target, 2);
          },
        },
      );
    }
  }

  advance(seconds: number, elapsed: number): void {
    this.#helicopter.rotor.rotation.y += seconds * 26;
    const active = this.#active === undefined ? undefined : this.#cars.get(this.#active);
    this.#halo.visible = active !== undefined && !active.isBusy;
    if (active) {
      const { position } = active.model.root;
      this.#halo.position.set(position.x, ROAD_TOP + 0.012, position.z);
      this.#halo.scale.setScalar(1 + Math.sin(elapsed * 4) * 0.07);
    }
  }

  #enter(id: PlayerId, vehicle: Vehicle, tile: number): Car {
    const model = buildVehicle(vehicle);
    const shield = new Mesh(
      new SphereGeometry(0.46, 24, 16),
      new MeshStandardMaterial({
        color: "#8fd8ff",
        transparent: true,
        opacity: 0.3,
        roughness: 0.05,
        metalness: 0.3,
        depthWrite: false,
      }),
    );
    model.root.scale.setScalar(VEHICLE_SCALE);
    shield.position.y = 0.18;
    shield.visible = false;
    model.root.add(shield);
    this.root.add(model.root);
    const car: Car = {
      model,
      shield,
      tile: -1,
      distance: distanceOfTile(tile),
      lane: 0,
      isBusy: false,
    };
    this.#cars.set(id, car);
    return car;
  }

  #park(player: Player, car: Car, present: ReadonlyArray<Player>): void {
    const neighbours = present.filter((other) => other.tile === player.tile);
    const slot = slotFor(neighbours.indexOf(player), neighbours.length);
    const target = distanceOfTile(player.tile) + slot.along;
    const start = car.tile === player.tile ? car.distance : target;
    const startLane = car.tile === player.tile ? car.lane : slot.lane;
    car.tile = player.tile;
    if (Math.abs(target - start) + Math.abs(slot.lane - startLane) < 0.01) {
      car.lane = slot.lane;
      this.#move(car, target, 1, 0);
      return;
    }
    this.timeline.add(
      520,
      (progress) => {
        if (car.isBusy) return;
        car.lane = MathUtils.lerp(startLane, slot.lane, progress);
        this.#move(car, MathUtils.lerp(start, target, progress), 1, 0);
      },
      { ease: easeInOut },
    );
  }

  #move(car: Car, distance: number, direction: 1 | -1, speed: number): void {
    const point = roadAt(distance, car.lane);
    const { root } = car.model;
    car.model.roll(distance - car.distance, point.curvature * 0.42);
    car.distance = distance;
    root.position.copy(point.position);
    root.position.y = ROAD_TOP + Math.abs(Math.sin(distance * 9)) * 0.008 * speed;
    root.rotation.y = point.heading;
    root.rotation.x = -0.035 * speed * direction;
    root.rotation.z = -point.curvature * 0.11 * speed;
  }

  #settle(car: Car): void {
    const { root } = car.model;
    this.timeline.add(
      420,
      (progress) => {
        root.rotation.x = Math.sin(progress * Math.PI * 2) * 0.05 * (1 - progress);
      },
      { ease: easeOut },
    );
  }

  #behind(car: Car): Vector3 {
    const { root } = car.model;
    return new Vector3(0, 0.08, -0.34).applyEuler(root.rotation).add(root.position);
  }
}
