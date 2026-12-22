import type { Group } from "three";
import { Kit } from "./kit.ts";

export interface MovingPart {
  readonly tile: number;
  readonly model: Group;
  readonly position: readonly [x: number, y: number, z: number];
  readonly speed: number;
}

const sails = (size: number): Group => {
  const kit = new Kit();
  for (let sail = 0; sail < 4; sail += 1) {
    kit.within({ rz: (sail / 4) * Math.PI * 2 }, () => {
      kit.box(0.014 * size, 0.5 * size, 0.014 * size, "#5b4634");
      kit.box(0.075 * size, 0.38 * size, 0.006, "#f1ead8", { x: 0.045 * size, y: 0.1 * size });
      for (let slat = 0; slat < 5; slat += 1) {
        kit.box(0.08 * size, 0.008, 0.01, "#5b4634", {
          x: 0.045 * size,
          y: (0.12 + slat * 0.085) * size,
        });
      }
    });
  }
  kit.ball(0.025 * size, "#5b4634");
  return kit.build();
};

const waterWheel = (radius: number): Group => {
  const kit = new Kit();
  for (const z of [-0.05, 0.05]) {
    kit.ring(radius, 0.014, "#7a5636", { z });
    kit.ring(radius * 0.62, 0.01, "#8b6742", { z });
    for (let spoke = 0; spoke < 8; spoke += 1) {
      kit.within({ z, rz: (spoke / 8) * Math.PI * 2 }, () => {
        kit.box(0.014, radius, 0.012, "#7a5636");
      });
    }
  }
  for (let paddle = 0; paddle < 20; paddle += 1) {
    kit.within({ rz: (paddle / 20) * Math.PI * 2 }, () => {
      kit.box(0.012, 0.06, 0.13, "#9b7750", { y: radius - 0.02 });
    });
  }
  kit.within({ rx: Math.PI / 2 }, () => kit.cylinder(0.03, 0.2, "#5b4030", { y: -0.1 }));
  return kit.build();
};

export const buildMovingParts = (): ReadonlyArray<MovingPart> => [
  { tile: 12, model: sails(1.25), position: [0.36, 0.82, 0.045], speed: 0.7 },
  { tile: 12, model: sails(0.72), position: [-0.48, 0.5, -0.365], speed: 0.85 },
  { tile: 12, model: sails(0.6), position: [-0.02, 0.43, -0.44], speed: 0.95 },
  { tile: 18, model: waterWheel(0.4), position: [-0.36, 0.45, 0.09], speed: 0.4 },
  { tile: 18, model: waterWheel(0.28), position: [0.42, 0.33, 0.09], speed: 0.55 },
];
