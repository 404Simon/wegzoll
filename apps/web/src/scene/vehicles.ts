import type { Vehicle } from "@wegzoll/contracts";
import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import { VEHICLE_COLORS } from "~/lib/palette.ts";
import { Kit, type Place } from "./kit.ts";
import { fadeOut, materials } from "./materials.ts";

interface Wheel {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
  readonly width?: number;
  readonly steers?: boolean;
  readonly spokes?: number;
}

interface Blueprint {
  readonly body: (kit: Kit, color: string) => void;
  readonly wheels: ReadonlyArray<Wheel>;
  readonly headlights: ReadonlyArray<readonly [x: number, y: number, z: number]>;
  readonly height: number;
}

const BEAM_LENGTH = 0.9;
const DARK = "#23272c";
const CHROME = "#d9dee2";
const CREAM = "#f6efdc";
const SKIN = "#edc6a2";
const TAN = "#cda366";
const PLATE = { ink: DARK, background: "#ffffff" } as const;
const GLASS = "#9fc4d4";

const pair = (z: number, x: number, radius: number, steers = false): ReadonlyArray<Wheel> => [
  { x, z, radius, steers },
  { x: -x, z, radius, steers },
];

const profile = (points: ReadonlyArray<readonly [z: number, y: number]>): Shape => {
  const outline = new Shape();
  for (const [index, [z, y]] of points.entries()) {
    if (index === 0) outline.moveTo(z, y);
    else outline.lineTo(z, y);
  }
  outline.closePath();
  return outline;
};

const sideProfile = (
  kit: Kit,
  points: ReadonlyArray<readonly [number, number]>,
  width: number,
  color: string,
): void => {
  kit.prism(profile(points), width, color, { ry: -Math.PI / 2 });
};

interface Rib {
  readonly z: number;
  readonly width: number;
  readonly floor: number;
  readonly deck: number;
  readonly fender: number;
}

const ribOutline = ({ z, width, floor, deck, fender }: Rib): ReadonlyArray<Vector3> => {
  const waist = (floor + fender) / 2;
  const half = [
    [0.8, floor],
    [0.96, floor + 0.012],
    [1, waist],
    [0.97, fender - 0.016],
    [0.88, fender - 0.003],
    [0.76, fender],
    [0.66, (fender + deck) / 2],
    [0.52, deck],
  ] as const;
  const right = half.map(([x, y]) => new Vector3(x * width, y, z));
  const left = right.map(({ x, y }) => new Vector3(-x, y, z)).toReversed();
  return [...right, new Vector3(0, deck, z), ...left, new Vector3(0, floor, z)];
};

const hull = (ribs: ReadonlyArray<Rib>): BufferGeometry => {
  const outlines = ribs.map(ribOutline);
  const around = outlines[0]?.length ?? 0;
  const faces = outlines.slice(1).flatMap((_, rib) =>
    Array.from({ length: around }, (_, index) => {
      const next = (index + 1) % around;
      const [a, b] = [rib * around + index, rib * around + next];
      return [a, b, a + around, b, b + around, a + around];
    }).flat(),
  );
  const geometry = new BufferGeometry().setFromPoints(outlines.flat()).setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
};

const lamps = (kit: Kit, x: number, y: number, z: number, radius = 0.02): void => {
  for (const side of [-1, 1]) {
    kit.within({ x: side * x, y, z, rx: Math.PI / 2 }, () => {
      kit.cylinder(radius, 0.014, "#fff3cf", { layer: "glow" }, { segments: 10 });
    });
  }
};

const tailLamps = (kit: Kit, x: number, y: number, z: number): void => {
  for (const side of [-1, 1]) kit.box(0.03, 0.025, 0.01, "#e5202a", { x: side * x, y, z });
};

const rider = (
  kit: Kit,
  y: number,
  z: number,
  jacket: string,
  helmet: string,
  reach = 1.15,
): void => {
  kit.cylinder(0.042, 0.12, jacket, { y, z }, { top: 0.034, segments: 9 });
  kit.ball(0.036, SKIN, { y: y + 0.15, z });
  kit.dome(0.042, helmet, { y: y + 0.152, z: z - 0.004 });
  for (const side of [-1, 1]) {
    kit.within({ x: side * 0.045, y: y + 0.1, z: z + 0.01, rx: reach }, () => {
      kit.cylinder(0.012, 0.12, jacket, {}, { segments: 6 });
    });
  }
};

const scooter = (kit: Kit, color: string): void => {
  kit.box(0.1, 0.02, 0.2, color, { y: 0.075, z: 0.02 });
  kit.within({ z: 0.13, y: 0.08, rx: -0.22 }, () => kit.box(0.13, 0.2, 0.02, color));
  kit.rock(0.085, color, { y: 0.13, z: -0.14 }, 0.95);
  kit.box(0.09, 0.09, 0.16, color, { y: 0.08, z: -0.13 });
  kit.box(0.08, 0.03, 0.18, "#6b4630", { y: 0.2, z: -0.1 });
  kit.box(0.06, 0.03, 0.12, color, { y: 0.1, z: 0.2 });
  kit.box(0.17, 0.014, 0.014, CHROME, { y: 0.285, z: 0.09 });
  kit.within({ y: 0.27, z: 0.11, rx: Math.PI / 2 }, () => {
    kit.cylinder(0.026, 0.018, "#fff3cf", { layer: "glow" }, { segments: 12 });
  });
  kit.box(0.07, 0.05, 0.06, "#c99b5c", { y: 0.23, z: -0.24 });
  rider(kit, 0.22, -0.07, CREAM, color);
  tailLamps(kit, 0.02, 0.14, -0.225);
};

const bakfiets = (kit: Kit, color: string): void => {
  kit.box(0.2, 0.12, 0.26, color, { y: 0.1, z: 0.16 });
  kit.box(0.17, 0.02, 0.23, "#7a5230", { y: 0.205, z: 0.16 });
  kit.box(0.215, 0.015, 0.275, "#c98a4c", { y: 0.215, z: 0.16 });
  for (const [x, z, bloom] of [
    [-0.05, 0.22, "#e85d75"],
    [0.05, 0.2, "#f5c211"],
    [0, 0.25, "#ffffff"],
    [-0.05, 0.12, "#f07fa2"],
    [0.05, 0.1, "#e5403a"],
  ] as const) {
    kit.cylinder(0.006, 0.07, "#4e8a3a", { x, y: 0.21, z }, { segments: 5 });
    kit.rock(0.024, bloom, { x, y: 0.29, z }, 1);
  }
  kit.within({ y: 0.12, z: 0.04, rx: -1.35 }, () => {
    kit.cylinder(0.011, 0.24, DARK, {}, { segments: 6 });
  });
  kit.cylinder(0.01, 0.15, DARK, { y: 0.1, z: -0.12 }, { segments: 6 });
  kit.box(0.05, 0.018, 0.08, "#6b4630", { y: 0.245, z: -0.12 });
  kit.box(0.18, 0.013, 0.013, CHROME, { y: 0.31, z: 0 });
  rider(kit, 0.25, -0.1, "#2f5f9f", "#f2ce4b");
  for (const side of [-1, 1]) {
    kit.within({ x: side * 0.032, y: 0.12, z: -0.06, rx: -0.3 }, () => {
      kit.cylinder(0.014, 0.14, "#3b4550", {}, { segments: 6 });
    });
  }
  lamps(kit, 0.07, 0.15, 0.295, 0.014);
};

const NOSE: ReadonlyArray<Rib> = [
  { z: 0.1, width: 0.134, floor: 0.045, deck: 0.147, fender: 0.149 },
  { z: 0.145, width: 0.139, floor: 0.045, deck: 0.14, fender: 0.152 },
  { z: 0.19, width: 0.143, floor: 0.045, deck: 0.132, fender: 0.153 },
  { z: 0.24, width: 0.141, floor: 0.045, deck: 0.122, fender: 0.15 },
  { z: 0.278, width: 0.137, floor: 0.045, deck: 0.113, fender: 0.144 },
  { z: 0.299, width: 0.134, floor: 0.045, deck: 0.106, fender: 0.13 },
  { z: 0.312, width: 0.131, floor: 0.046, deck: 0.1, fender: 0.109 },
  { z: 0.326, width: 0.125, floor: 0.048, deck: 0.092, fender: 0.096 },
  { z: 0.336, width: 0.108, floor: 0.052, deck: 0.084, fender: 0.088 },
  { z: 0.339, width: 0.07, floor: 0.056, deck: 0.076, fender: 0.079 },
  { z: 0.34, width: 0, floor: 0.066, deck: 0.066, fender: 0.066 },
];

const CABIN: ReadonlyArray<Rib> = [
  { z: -0.1, width: 0.137, floor: 0.045, deck: 0.111, fender: 0.15 },
  { z: 0, width: 0.134, floor: 0.045, deck: 0.111, fender: 0.148 },
  { z: 0.1, width: 0.134, floor: 0.045, deck: 0.111, fender: 0.149 },
];

const TAIL: ReadonlyArray<Rib> = [
  { z: -0.342, width: 0, floor: 0.09, deck: 0.09, fender: 0.09 },
  { z: -0.34, width: 0.112, floor: 0.056, deck: 0.102, fender: 0.105 },
  { z: -0.333, width: 0.128, floor: 0.048, deck: 0.113, fender: 0.118 },
  { z: -0.312, width: 0.137, floor: 0.046, deck: 0.122, fender: 0.131 },
  { z: -0.27, width: 0.144, floor: 0.045, deck: 0.135, fender: 0.145 },
  { z: -0.225, width: 0.149, floor: 0.045, deck: 0.147, fender: 0.156 },
  { z: -0.18, width: 0.15, floor: 0.045, deck: 0.156, fender: 0.16 },
  { z: -0.14, width: 0.145, floor: 0.045, deck: 0.16, fender: 0.158 },
  { z: -0.1, width: 0.137, floor: 0.045, deck: 0.158, fender: 0.15 },
];

const oval = (
  kit: Kit,
  [width, height, depth]: readonly [number, number, number],
  color: string,
  place?: Place,
): void => {
  kit.add(new SphereGeometry(1, 20, 12).scale(width / 2, height / 2, depth / 2), color, place);
};

const wheelArch = (kit: Kit, x: number, z: number, color: string): void => {
  kit.within({ x, y: 0.063, z, ry: Math.PI / 2 }, () => {
    kit.cylinder(0.071, 0.012, DARK, { z: -0.006, rx: Math.PI / 2 }, { segments: 24 });
    kit.add(new TorusGeometry(0.071, 0.007, 8, 20, Math.PI), color);
  });
};

const cabrioFront = (kit: Kit, color: string): void => {
  for (const side of [-1, 1]) {
    kit.within({ x: side * 0.1, y: 0.122, z: 0.301, rx: 1, rz: side * -0.12 }, () => {
      oval(kit, [0.057, 0.02, 0.07], CHROME);
      oval(kit, [0.049, 0.028, 0.06], "#fff3cf", { layer: "glow" });
    });
    kit.within({ x: side * 0.09, z: 0.326, ry: side * 0.42 }, () => {
      kit.box(0.06, 0.022, 0.016, DARK, { y: 0.052 });
      kit.box(0.052, 0.006, 0.018, "#ffffff", { y: 0.077, layer: "glow" });
    });
  }
  kit.box(0.13, 0.016, 0.016, DARK, { y: 0.047, z: 0.334 });
  kit.sign("S GO 911", { width: 0.08, height: 0.017 }, PLATE, { y: 0.073, z: 0.3425 });
  oval(kit, [0.012, 0.005, 0.016], "#f2c230", { y: 0.099, z: 0.312, rx: 0.5 });
  kit.within({ y: 0.146, z: 0.108, rx: -1 }, () => {
    kit.box(0.2, 0.098, 0.005, GLASS);
    for (const side of [-1, 1]) kit.box(0.011, 0.104, 0.011, color, { x: side * 0.103 });
    kit.box(0.217, 0.011, 0.011, color, { y: 0.097 });
  });
};

const cabrioCabin = (kit: Kit, color: string): void => {
  kit.box(0.186, 0.014, 0.2, DARK, { y: 0.106 });
  for (const z of [-0.096, 0.095]) kit.box(0.18, 0.034, 0.01, DARK, { y: 0.11, z });
  for (const side of [-1, 1]) {
    oval(kit, [0.07, 0.11, 0.034], TAN, { x: side * 0.048, y: 0.15, z: -0.07, rx: -0.15 });
    oval(kit, [0.044, 0.044, 0.024], TAN, { x: side * 0.048, y: 0.208, z: -0.08 });
    oval(kit, [0.036, 0.024, 0.022], color, { x: side * 0.141, y: 0.157, z: 0.07 });
    for (const z of [-0.088, 0.078])
      kit.box(0.002, 0.085, 0.003, DARK, { x: side * 0.134, y: 0.054, z });
    kit.box(0.004, 0.007, 0.024, CHROME, { x: side * 0.1345, y: 0.124, z: -0.064 });
    kit.box(0.006, 0.01, 0.22, DARK, { x: side * 0.132, y: 0.044 });
  }
  kit.within({ x: 0.048, y: 0.162, z: 0.052, rx: -0.45 }, () => kit.ring(0.024, 0.004, DARK));
  kit.within({ x: 0.048 }, () => rider(kit, 0.1, -0.04, "#e9e4d4", "#7a4a2f", 2.2));
};

const cabrioTail = (kit: Kit): void => {
  oval(kit, [0.2, 0.03, 0.07], DARK, { y: 0.157, z: -0.118 });
  kit.within({ y: 0.145, z: -0.224, rx: -0.27 }, () => {
    for (let slat = 0; slat < 5; slat += 1) {
      kit.box(0.12, 0.004, 0.006, DARK, { y: 0.0015, z: -slat * 0.011 });
    }
  });
  kit.box(0.236, 0.011, 0.012, "#e5202a", { y: 0.106, z: -0.336 });
  kit.box(0.2, 0.014, 0.012, DARK, { y: 0.049, z: -0.337 });
  for (const side of [-1, 1]) {
    kit.within({ x: side * 0.05, y: 0.056, z: -0.342, rx: Math.PI / 2 }, () => {
      kit.cylinder(0.011, 0.02, CHROME, { y: -0.01 }, { segments: 10 });
    });
  }
  kit.sign("S GO 911", { width: 0.08, height: 0.017 }, PLATE, {
    y: 0.083,
    z: -0.3435,
    ry: Math.PI,
  });
};

const roadster = (kit: Kit, color: string): void => {
  for (const ribs of [NOSE, CABIN, TAIL]) kit.add(hull(ribs), color);
  for (const side of [-1, 1]) {
    wheelArch(kit, side * 0.134, 0.188, color);
    wheelArch(kit, side * 0.142, -0.182, color);
  }
  cabrioFront(kit, color);
  cabrioCabin(kit, color);
  cabrioTail(kit);
};

const taxi = (kit: Kit, color: string): void => {
  sideProfile(
    kit,
    [
      [-0.31, 0.06],
      [0.31, 0.06],
      [0.32, 0.15],
      [0.13, 0.175],
      [-0.29, 0.18],
      [-0.32, 0.14],
    ],
    0.27,
    color,
  );
  sideProfile(
    kit,
    [
      [-0.23, 0.17],
      [0.14, 0.17],
      [0.07, 0.275],
      [-0.17, 0.275],
    ],
    0.225,
    GLASS,
  );
  sideProfile(
    kit,
    [
      [-0.175, 0.268],
      [0.075, 0.268],
      [0.06, 0.292],
      [-0.16, 0.292],
    ],
    0.235,
    color,
  );
  kit.box(0.235, 0.1, 0.018, color, { y: 0.17, z: -0.05 });
  kit.box(0.1, 0.035, 0.05, "#fff3cf", { y: 0.292, z: -0.05, layer: "glow" });
  for (let check = -5; check <= 5; check += 1) {
    if (check % 2 === 0) kit.box(0.276, 0.022, 0.028, DARK, { y: 0.125, z: check * 0.05 });
  }
  kit.box(0.25, 0.025, 0.02, CHROME, { y: 0.065, z: 0.32 });
  kit.box(0.25, 0.025, 0.02, CHROME, { y: 0.065, z: -0.32 });
  kit.box(0.17, 0.05, 0.13, "#8a5a34", { y: 0.182, z: -0.25 });
  lamps(kit, 0.1, 0.12, 0.318);
  tailLamps(kit, 0.1, 0.12, -0.322);
};

const tractor = (kit: Kit, color: string): void => {
  kit.box(0.13, 0.12, 0.28, color, { y: 0.12, z: 0.13 });
  kit.box(0.135, 0.02, 0.2, CREAM, { y: 0.19, z: 0.13 });
  kit.box(0.12, 0.1, 0.012, DARK, { y: 0.13, z: 0.272 });
  kit.box(0.17, 0.07, 0.2, color, { y: 0.1, z: -0.1 });
  for (const side of [-1, 1]) {
    kit.within({ x: side * 0.13, y: 0.13, z: -0.15 }, () => {
      const fender = new CylinderGeometry(0.15, 0.15, 0.07, 14, 1, false, -Math.PI / 2, Math.PI);
      kit.add(fender.rotateX(-Math.PI / 2).rotateY(Math.PI / 2), color);
    });
  }
  kit.cylinder(0.014, 0.17, DARK, { x: 0.045, y: 0.23, z: 0.18 }, { segments: 8 });
  kit.cylinder(0.018, 0.02, DARK, { x: 0.045, y: 0.39, z: 0.18 }, { segments: 8 });
  kit.box(0.12, 0.03, 0.11, "#6b4630", { y: 0.2, z: -0.15 });
  kit.within({ y: 0.24, z: 0.02, rx: -0.5 }, () => {
    kit.ring(0.045, 0.008, DARK, { rx: Math.PI / 2 });
  });
  for (const x of [-0.1, 0.1]) kit.box(0.014, 0.24, 0.014, DARK, { x, y: 0.23, z: -0.24 });
  for (const x of [-0.1, 0.1]) kit.box(0.014, 0.24, 0.014, DARK, { x, y: 0.23, z: 0 });
  kit.box(0.25, 0.018, 0.3, color, { y: 0.47, z: -0.12 });
  rider(kit, 0.215, -0.14, "#5d7fa8", "#4c6b3c");
  kit.cylinder(0.055, 0.008, "#4c6b3c", { y: 0.372, z: -0.14 }, { segments: 12 });
  lamps(kit, 0.075, 0.19, 0.27, 0.018);
  tailLamps(kit, 0.14, 0.24, -0.25);
};

const van = (kit: Kit, color: string): void => {
  sideProfile(
    kit,
    [
      [-0.31, 0.065],
      [0.29, 0.065],
      [0.31, 0.16],
      [0.22, 0.2],
      [0.15, 0.31],
      [0.1, 0.37],
      [-0.29, 0.37],
      [-0.31, 0.33],
    ],
    0.27,
    color,
  );
  for (let ridge = 0; ridge < 9; ridge += 1) {
    kit.box(0.278, 0.2, 0.012, color, { y: 0.1, z: -0.29 + ridge * 0.045 });
  }
  kit.within({ y: 0.21, z: 0.216, rx: -0.6 }, () => {
    kit.box(0.22, 0.11, 0.008, GLASS);
    kit.box(0.01, 0.11, 0.012, color);
  });
  for (const side of [-1, 1])
    kit.box(0.006, 0.09, 0.09, GLASS, { x: side * 0.137, y: 0.21, z: 0.11 });
  kit.box(0.2, 0.05, 0.012, CREAM, { y: 0.3, z: -0.312 });
  kit.box(0.006, 0.09, 0.2, CREAM, { x: 0.142, y: 0.2, z: -0.13 });
  kit.box(0.006, 0.09, 0.2, CREAM, { x: -0.142, y: 0.2, z: -0.13 });
  for (const side of [-1, 1]) {
    kit.within({ x: side * 0.145, y: 0.22, z: -0.13, rx: 0.5 }, () => {
      kit.box(0.006, 0.02, 0.13, "#d9a35a", { y: 0.02 });
    });
  }
  kit.box(0.24, 0.035, 0.2, "#b7c0c8", { y: 0.375, z: -0.12 });
  for (const x of [-0.06, 0.02]) {
    kit.within({ x, y: 0.42, z: -0.12, rx: Math.PI / 2 }, () => {
      kit.cylinder(0.018, 0.2, "#d9a35a", { y: -0.1 }, { segments: 7 });
    });
  }
  lamps(kit, 0.1, 0.14, 0.31, 0.024);
  tailLamps(kit, 0.11, 0.11, -0.313);
};

const cab = (kit: Kit, color: string): void => {
  sideProfile(
    kit,
    [
      [-0.31, 0.06],
      [0.32, 0.06],
      [0.32, 0.15],
      [0.29, 0.185],
      [0.13, 0.2],
      [-0.3, 0.2],
      [-0.32, 0.12],
    ],
    0.26,
    color,
  );
  sideProfile(
    kit,
    [
      [-0.27, 0.19],
      [0.13, 0.19],
      [0.07, 0.315],
      [-0.2, 0.315],
    ],
    0.225,
    GLASS,
  );
  sideProfile(
    kit,
    [
      [-0.215, 0.305],
      [0.08, 0.305],
      [0.05, 0.338],
      [-0.17, 0.338],
    ],
    0.235,
    color,
  );
  for (const z of [-0.09, 0.06]) kit.box(0.232, 0.12, 0.016, color, { y: 0.19, z });
  for (const side of [-1, 1]) {
    kit.rock(0.06, color, { x: side * 0.11, y: 0.11, z: 0.21 }, 0.95);
    kit.rock(0.06, color, { x: side * 0.11, y: 0.11, z: -0.2 }, 0.95);
  }
  kit.box(0.09, 0.1, 0.02, CHROME, { y: 0.08, z: 0.318 });
  kit.box(0.26, 0.022, 0.02, CHROME, { y: 0.06, z: 0.33 });
  kit.box(0.085, 0.034, 0.035, "#ffb13d", { y: 0.338, z: 0.02, layer: "glow" });
  lamps(kit, 0.09, 0.15, 0.314, 0.024);
  tailLamps(kit, 0.1, 0.12, -0.322);
};

const camper = (kit: Kit, color: string): void => {
  sideProfile(
    kit,
    [
      [-0.33, 0.065],
      [0.31, 0.065],
      [0.33, 0.19],
      [-0.33, 0.19],
    ],
    0.28,
    color,
  );
  sideProfile(
    kit,
    [
      [-0.33, 0.19],
      [0.33, 0.19],
      [0.27, 0.35],
      [-0.31, 0.35],
    ],
    0.28,
    CREAM,
  );
  kit.box(0.284, 0.012, 0.65, CHROME, { y: 0.184 });
  for (const side of [-1, 1]) {
    for (const z of [-0.2, -0.04, 0.12]) {
      kit.box(0.006, 0.09, 0.12, GLASS, { x: side * 0.141, y: 0.225, z });
    }
  }
  kit.within({ y: 0.2, z: 0.322, rx: -0.36 }, () => {
    kit.box(0.24, 0.12, 0.012, GLASS);
    kit.box(0.012, 0.12, 0.016, CREAM);
  });
  kit.within({ z: 0.33, y: 0.07 }, () => {
    kit.box(0.09, 0.1, 0.006, CREAM);
    kit.cylinder(0.03, 0.01, CHROME, { y: 0.075, rx: Math.PI / 2 }, { segments: 14 });
  });
  kit.box(0.23, 0.02, 0.4, "#b98a55", { y: 0.352, z: -0.02 });
  kit.box(0.09, 0.05, 0.13, "#8a5a34", { x: -0.05, y: 0.37, z: -0.12 });
  kit.box(0.07, 0.04, 0.1, "#3f6f8f", { x: 0.05, y: 0.37, z: -0.1 });
  kit.within({ x: 0.02, y: 0.385, z: 0.08, rx: Math.PI / 2 }, () => {
    kit.add(new CylinderGeometry(0.05, 0.05, 0.02, 14).scale(1, 1, 1), "#f07f1e");
  });
  kit.within({ x: -0.07, y: 0.378, z: 0.02 }, () => {
    for (const side of [-1, 1]) kit.box(0.014, 0.008, 0.34, "#e5403a", { x: side * 0.014 });
  });
  lamps(kit, 0.1, 0.14, 0.327, 0.026);
  tailLamps(kit, 0.115, 0.13, -0.333);
};

const BLUEPRINTS: Readonly<Record<Vehicle, Blueprint>> = {
  scooter: {
    body: scooter,
    wheels: [
      { x: 0, z: 0.2, radius: 0.06, width: 0.035, steers: true },
      { x: 0, z: -0.16, radius: 0.06, width: 0.04 },
    ],
    headlights: [[0, 0.27, 0.12]],
    height: 0.45,
  },
  bakfiets: {
    body: bakfiets,
    wheels: [
      { x: 0, z: 0.33, radius: 0.07, width: 0.02, steers: true },
      { x: 0, z: -0.24, radius: 0.1, width: 0.02 },
    ],
    headlights: [[0, 0.15, 0.3]],
    height: 0.48,
  },
  roadster: {
    body: roadster,
    wheels: [...pair(0.188, 0.124, 0.062, true), ...pair(-0.182, 0.132, 0.064)].map((wheel) => ({
      ...wheel,
      spokes: 5,
    })),
    headlights: [
      [0.1, 0.122, 0.315],
      [-0.1, 0.122, 0.315],
    ],
    height: 0.36,
  },
  taxi: {
    body: taxi,
    wheels: [...pair(0.2, 0.125, 0.062, true), ...pair(-0.2, 0.125, 0.062)],
    headlights: [
      [0.1, 0.12, 0.32],
      [-0.1, 0.12, 0.32],
    ],
    height: 0.36,
  },
  tractor: {
    body: tractor,
    wheels: [...pair(0.2, 0.1, 0.075, true), ...pair(-0.15, 0.13, 0.13)],
    headlights: [
      [0.075, 0.19, 0.28],
      [-0.075, 0.19, 0.28],
    ],
    height: 0.52,
  },
  van: {
    body: van,
    wheels: [...pair(0.2, 0.125, 0.064, true), ...pair(-0.21, 0.125, 0.064)],
    headlights: [
      [0.1, 0.14, 0.32],
      [-0.1, 0.14, 0.32],
    ],
    height: 0.46,
  },
  cab: {
    body: cab,
    wheels: [...pair(0.21, 0.12, 0.066, true), ...pair(-0.2, 0.12, 0.066)],
    headlights: [
      [0.09, 0.15, 0.32],
      [-0.09, 0.15, 0.32],
    ],
    height: 0.4,
  },
  camper: {
    body: camper,
    wheels: [...pair(0.2, 0.13, 0.066, true), ...pair(-0.21, 0.13, 0.066)],
    headlights: [
      [0.1, 0.14, 0.335],
      [-0.1, 0.14, 0.335],
    ],
    height: 0.46,
  },
};

const buildWheel = ({ radius, width = 0.045, spokes = 0 }: Wheel): Group => {
  const kit = new Kit();
  kit.within({ x: -width / 2, rz: -Math.PI / 2 }, () => {
    kit.cylinder(radius, width, DARK, {}, { segments: 16 });
    if (spokes === 0) {
      kit.cylinder(radius * 0.58, width + 0.006, CHROME, { y: -0.003 }, { segments: 10 });
      kit.box(radius * 0.9, width + 0.01, radius * 0.18, "#8b9299", { y: -0.005 });
      return;
    }
    kit.cylinder(radius * 0.8, width + 0.004, CHROME, { y: -0.002 }, { segments: 24 });
    kit.cylinder(radius * 0.66, width + 0.006, "#7d868e", { y: -0.003 }, { segments: 24 });
    kit.cylinder(radius * 0.16, width + 0.012, CHROME, { y: -0.006 }, { segments: 12 });
    for (let spoke = 0; spoke < spokes; spoke += 1) {
      kit.within({ ry: (spoke / spokes) * Math.PI * 2 }, () => {
        kit.box(radius * 0.36, width + 0.01, radius * 0.66, DARK, { y: -0.005, z: radius * 0.33 });
      });
    }
  });
  return kit.build();
};

const buildBeam = (): Mesh => {
  const geometry = new ConeGeometry(0.17, BEAM_LENGTH, 18, 6, true)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, BEAM_LENGTH / 2);
  fadeOut(geometry, (_, z) => 1 - z / BEAM_LENGTH);
  const beam = new Mesh(geometry, materials.beam);
  beam.rotation.x = 0.07;
  beam.userData["beam"] = true;
  return beam;
};

export interface VehicleModel {
  readonly root: Group;
  readonly height: number;
  readonly roll: (distance: number, steering: number) => void;
}

export const buildVehicle = (vehicle: Vehicle): VehicleModel => {
  const blueprint = BLUEPRINTS[vehicle];
  const kit = new Kit();
  blueprint.body(kit, VEHICLE_COLORS[vehicle]);
  const root = kit.build();
  for (const child of root.children) {
    if (child instanceof Mesh && child.material === materials.solid)
      child.material = materials.paint;
  }
  const wheels = blueprint.wheels.map((wheel) => {
    const pivot = new Group();
    const spinner = buildWheel(wheel);
    pivot.position.set(wheel.x, wheel.radius, wheel.z);
    pivot.add(spinner);
    root.add(pivot);
    return { pivot, spinner, wheel };
  });
  for (const [x, y, z] of blueprint.headlights) {
    const beam = buildBeam();
    beam.position.set(x, y, z);
    root.add(beam);
  }
  return {
    root,
    height: blueprint.height,
    roll: (distance, steering) => {
      for (const { pivot, spinner, wheel } of wheels) {
        spinner.rotation.x += distance / wheel.radius;
        if (wheel.steers) pivot.rotation.y = steering;
      }
    },
  };
};
