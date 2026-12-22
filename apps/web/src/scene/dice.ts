import type { TurboFace } from "@wegzoll/contracts";
import {
  CanvasTexture,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { PLAZA_TOP } from "./board.ts";
import { SIGN_FONT } from "./signs.ts";
import { easeOut, linear, type Timeline } from "./timeline.ts";

const SIZE = 0.46;
const FACE_PIXELS = 128;
const FLIGHT = 0.68;

const NORMALS = [
  new Vector3(1, 0, 0),
  new Vector3(-1, 0, 0),
  new Vector3(0, 1, 0),
  new Vector3(0, -1, 0),
  new Vector3(0, 0, 1),
  new Vector3(0, 0, -1),
] as const;

const PIP_FACES = [1, 6, 2, 5, 3, 4] as const;
const TURBO_FACES = ["plus1", "plus2", "plus3", "steer", "express", "steer"] as const;
const TURBO_GLYPHS: Readonly<Record<TurboFace, string>> = {
  plus1: "+1",
  plus2: "+2",
  plus3: "+3",
  steer: "⇄",
  express: "»",
};

const PIPS: Readonly<Record<number, ReadonlyArray<readonly [number, number]>>> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

const paintFace = (
  background: string,
  draw: (pen: CanvasRenderingContext2D) => void,
): MeshStandardMaterial => {
  const canvas = document.createElement("canvas");
  canvas.width = FACE_PIXELS;
  canvas.height = FACE_PIXELS;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser cannot draw on a canvas");
  pen.fillStyle = background;
  pen.fillRect(0, 0, FACE_PIXELS, FACE_PIXELS);
  pen.translate(FACE_PIXELS / 2, FACE_PIXELS / 2);
  draw(pen);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return new MeshStandardMaterial({ map, roughness: 0.28 });
};

const pipFace = (value: number): MeshStandardMaterial =>
  paintFace("#fbfaf5", (pen) => {
    pen.fillStyle = value === 1 ? "#d8232a" : "#1c2126";
    for (const [x, y] of PIPS[value] ?? []) {
      pen.beginPath();
      pen.arc(x * 31, y * 31, value === 1 ? 19 : 13, 0, Math.PI * 2);
      pen.fill();
    }
  });

const turboFace = (face: TurboFace): MeshStandardMaterial =>
  paintFace("#f7c600", (pen) => {
    pen.fillStyle = "#1c2126";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.font = `800 ${face === "express" ? 104 : 64}px ${SIGN_FONT}`;
    pen.fillText(TURBO_GLYPHS[face], 0, face === "express" ? -4 : 5);
  });

const UP = new Vector3(0, 1, 0);

const restingRotation = (faceIndex: number, yaw: number): Quaternion => {
  const up = new Quaternion().setFromUnitVectors(NORMALS[faceIndex] ?? UP, UP);
  return new Quaternion().setFromAxisAngle(UP, yaw).multiply(up);
};

const bounce = (progress: number): number => {
  const hops = [
    { until: 0.42, height: 2.1, from: -0.42 },
    { until: 0.72, height: 0.62, from: 0.42 },
    { until: 0.9, height: 0.2, from: 0.72 },
    { until: 1, height: 0.05, from: 0.9 },
  ];
  const hop = hops.find((candidate) => progress <= candidate.until);
  if (!hop) return 0;
  const middle = (hop.from + hop.until) / 2;
  const reach = (hop.until - hop.from) / 2;
  return hop.height * (1 - ((progress - middle) / reach) ** 2);
};

export class Dice {
  readonly root = new Group();
  readonly #pair: ReadonlyArray<Mesh>;
  readonly #turbo: Mesh;

  constructor(private readonly timeline: Timeline) {
    const geometry = new RoundedBoxGeometry(SIZE, SIZE, SIZE, 4, 0.075);
    const pips = PIP_FACES.map(pipFace);
    const make = (materials: Array<MeshStandardMaterial>): Mesh => {
      const die = new Mesh(geometry, materials);
      die.castShadow = true;
      die.visible = false;
      this.root.add(die);
      return die;
    };
    this.#pair = [make(pips), make(pips)];
    this.#turbo = make(TURBO_FACES.map(turboFace));
  }

  throw(
    values: readonly [number, number],
    turbo: TurboFace | null,
    from: Vector3,
    duration: number,
  ): void {
    const heading = Math.atan2(-from.x, -from.z);
    const faces = values.map((value) => PIP_FACES.findIndex((face) => face === value));
    const dice = [
      { die: this.#pair[0], face: faces[0], spot: new Vector3(-0.42, 0, 0.12) },
      { die: this.#pair[1], face: faces[1], spot: new Vector3(0.36, 0, -0.2) },
      {
        die: this.#turbo,
        face: turbo ? TURBO_FACES.indexOf(turbo) : -1,
        spot: new Vector3(0.1, 0, 0.62),
      },
    ];
    this.#turbo.visible = false;
    for (const [index, { die, face, spot }] of dice.entries()) {
      if (!die || face === undefined || face < 0) continue;
      this.#toss(die, face, spot.applyAxisAngle(UP, heading), from, duration, index);
    }
  }

  #toss(
    die: Mesh,
    face: number,
    spot: Vector3,
    from: Vector3,
    duration: number,
    index: number,
  ): void {
    const rest = restingRotation(face, index * 1.7 + from.x * 0.3 + 0.35);
    const travel = spot.clone().sub(from);
    const axis = new Vector3(travel.z, 0.25 - index * 0.2, -travel.x).normalize();
    const start = from.clone().multiplyScalar(0.62);
    const spin = new Quaternion();
    die.visible = true;
    this.timeline.add(
      duration * FLIGHT,
      (progress) => {
        const slide = easeOut(progress);
        die.position.lerpVectors(start, spot, slide);
        die.position.y = PLAZA_TOP + SIZE / 2 + bounce(progress);
        const turnsLeft = (1 - progress) ** 1.7 * (11 + index * 2.5);
        die.quaternion.copy(spin.setFromAxisAngle(axis, -turnsLeft)).multiply(rest);
      },
      { ease: linear, delay: index * 45 },
    );
  }
}
