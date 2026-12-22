import { ConeGeometry, SphereGeometry } from "three";
import type { Kit, Place } from "../kit.ts";

export const tree = (kit: Kit, place: Place, size = 1, color = "#5c9a48"): void => {
  kit.within(place, () => {
    kit.cylinder(0.02 * size, 0.12 * size, "#7a5a3c", {}, { segments: 6 });
    kit.rock(0.11 * size, color, { y: 0.2 * size }, 1.05);
    kit.rock(0.08 * size, color, { x: 0.05 * size, y: 0.28 * size, z: 0.03 * size }, 1);
  });
};

export const pine = (kit: Kit, place: Place, size = 1, color = "#2f6b4a"): void => {
  kit.within(place, () => {
    kit.cylinder(0.018 * size, 0.1 * size, "#6d4f36", {}, { segments: 6 });
    kit.cone(0.12 * size, 0.2 * size, color, { y: 0.07 * size }, 7);
    kit.cone(0.095 * size, 0.17 * size, color, { y: 0.18 * size, ry: 0.4 }, 7);
    kit.cone(0.065 * size, 0.15 * size, color, { y: 0.28 * size, ry: 0.8 }, 7);
  });
};

export const cypress = (kit: Kit, place: Place, size = 1): void => {
  kit.within(place, () => {
    kit.cylinder(0.015 * size, 0.06 * size, "#6d4f36", {}, { segments: 6 });
    kit.add(coneLike(size), "#3f6b3a", { y: 0.04 * size });
  });
};

export const palm = (kit: Kit, place: Place, size = 1): void => {
  kit.within(place, () => {
    kit.cylinder(
      0.024 * size,
      0.4 * size,
      "#a07b4f",
      { rz: 0.08 },
      { top: 0.016 * size, segments: 7 },
    );
    for (let leaf = 0; leaf < 7; leaf += 1) {
      kit.within({ y: 0.4 * size, x: -0.03 * size, ry: (leaf / 7) * Math.PI * 2 }, () => {
        kit.add(leafLike(size), "#5e9a45", { rx: 0.45 });
      });
    }
  });
};

const coneLike = (size: number) =>
  new SphereGeometry(0.055 * size, 8, 8).scale(1, 3.6, 1).translate(0, 0.19 * size, 0);

const leafLike = (size: number) =>
  new ConeGeometry(0.035 * size, 0.24 * size, 4)
    .scale(1, 1, 0.25)
    .rotateX(Math.PI / 2)
    .translate(0, 0, 0.11 * size);

export interface HouseLook {
  readonly width: number;
  readonly depth: number;
  readonly walls: number;
  readonly roof: number;
  readonly wallColor: string;
  readonly roofColor: string;
}

export const gabledHouse = (kit: Kit, look: HouseLook, place: Place): void => {
  const { width, depth, walls, roof, wallColor, roofColor } = look;
  kit.within(place, () => {
    kit.box(width, walls, depth, wallColor);
    kit.gable(width, roof, depth, wallColor, { y: walls });
    const slope = Math.atan2(roof, width / 2);
    const run = Math.hypot(roof, width / 2) + 0.03;
    for (const side of [-1, 1]) {
      kit.within({ y: walls + roof, rz: side * -slope }, () => {
        kit.box(run, 0.022, depth + 0.05, roofColor, { x: (side * run) / 2, y: -0.004 });
      });
    }
  });
};

export const flag = (kit: Kit, place: Place, colors: ReadonlyArray<string>): void => {
  kit.within(place, () => {
    kit.cylinder(0.008, 0.34, "#e8e8e4", {}, { segments: 6 });
    const height = 0.1 / colors.length;
    for (const [index, color] of colors.entries()) {
      kit.box(0.15, height, 0.008, color, { x: 0.08, y: 0.33 - (index + 1) * height });
    }
  });
};

export const boat = (kit: Kit, place: Place, color: string, length = 0.34): void => {
  kit.within(place, () => {
    kit.box(0.09, 0.035, length * 0.7, color);
    kit.pyramid(0.09, length * 0.2, 0.035, color, { y: 0.0175, z: length * 0.35, rx: Math.PI / 2 });
    kit.box(0.06, 0.012, length * 0.5, "#e9d8b0", { y: 0.03 });
  });
};
