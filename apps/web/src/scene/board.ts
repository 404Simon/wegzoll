import { BOARD_SIZE } from "@wegzoll/game";
import {
  BufferAttribute,
  BufferGeometry,
  type CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Kit } from "./kit.ts";
import { pine, tree } from "./landmarks/details.ts";
import {
  HALF_BOARD,
  HALF_INNER,
  LAP,
  ROAD_TOP,
  ROAD_WIDTH,
  roadAt,
  TILE_DEPTH,
  TILE_TOP,
  tileFrame,
} from "./layout.ts";

import { fadeOut, materials } from "./materials.ts";
import { atlasCell } from "./signs.ts";
import { GROUND, PLAZA_RADIUS } from "./terrain.ts";

const FACE_DEPTH = TILE_DEPTH - ROAD_WIDTH;
const PLINTH_EDGE = 0.32;
const LAMPS = 28;
const POOL_RADIUS = 1.15;

const roundedSquare = (half: number, radius: number): Shape => {
  const outline = new Shape();
  outline.moveTo(-half + radius, -half);
  outline.lineTo(half - radius, -half);
  outline.absarc(half - radius, -half + radius, radius, -Math.PI / 2, 0, false);
  outline.lineTo(half, half - radius);
  outline.absarc(half - radius, half - radius, radius, 0, Math.PI / 2, false);
  outline.lineTo(-half + radius, half);
  outline.absarc(-half + radius, half - radius, radius, Math.PI / 2, Math.PI, false);
  outline.lineTo(-half, -half + radius);
  outline.absarc(-half + radius, -half + radius, radius, Math.PI, Math.PI * 1.5, false);
  return outline;
};

const buildPlinth = (): Group => {
  const kit = new Kit();
  const slab = (half: number, height: number, color: string, y: number, hole = 0) => {
    const outline = roundedSquare(half, 1.7);
    if (hole > 0) outline.holes.push(roundedSquare(hole, 0.01));
    kit.within({ y, rx: -Math.PI / 2 }, () => {
      kit.prism(outline, height, color, { z: height / 2 }, 14);
    });
  };
  slab(HALF_BOARD + PLINTH_EDGE, 0.3, "#5d4130", -0.42);
  slab(HALF_BOARD + PLINTH_EDGE - 0.06, 0.05, "#c79a4b", -0.12);
  slab(HALF_BOARD + PLINTH_EDGE - 0.1, 0.17, "#d5d8d2", -0.07, HALF_INNER);
  return kit.build();
};

const buildFaces = (texture: CanvasTexture): Mesh => {
  const faces = Array.from({ length: BOARD_SIZE }, (_, tile) => {
    const { center, rotation, width } = tileFrame(tile);
    const inset = 0.035;
    const geometry = new PlaneGeometry(
      Math.min(width, FACE_DEPTH + 0.05) - inset,
      FACE_DEPTH - inset,
    ).rotateX(-Math.PI / 2);
    const cell = atlasCell(tile);
    const uv = geometry.getAttribute("uv");
    for (let index = 0; index < uv.count; index += 1) {
      uv.setXY(index, cell.u + uv.getX(index) * cell.width, cell.v + uv.getY(index) * cell.height);
    }
    const isCorner = tile % 10 === 0;
    return geometry
      .rotateY(isCorner ? Math.PI / 4 : 0)
      .scale(isCorner ? 0.78 : 1, 1, isCorner ? 0.78 : 1)
      .translate(isCorner ? -0.36 : 0, 0, -ROAD_WIDTH / 2 + (isCorner ? 0.12 : 0))
      .rotateY(rotation)
      .translate(center.x, TILE_TOP + 0.004, center.z);
  });
  const mesh = new Mesh(
    mergeGeometries(faces),
    new MeshStandardMaterial({ map: texture, roughness: 0.6 }),
  );
  mesh.receiveShadow = true;
  return mesh;
};

const ribbon = (
  from: number,
  to: number,
  inner: number,
  outer: number,
  steps: number,
): BufferGeometry => {
  const vertices: Array<number> = [];
  for (let step = 0; step < steps; step += 1) {
    const a = from + ((to - from) * step) / steps;
    const b = from + ((to - from) * (step + 1)) / steps;
    const corners = [
      roadAt(a, inner),
      roadAt(b, inner),
      roadAt(a, outer),
      roadAt(b, inner),
      roadAt(b, outer),
      roadAt(a, outer),
    ];
    for (const { position } of corners) vertices.push(position.x, 0, position.z);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(vertices), 3));
  geometry.computeVertexNormals();
  return geometry;
};

const buildRoad = (): Group => {
  const road = new Group();
  const half = ROAD_WIDTH / 2;
  const lay = (geometry: BufferGeometry, color: string, y: number) => {
    const surface = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: 0.92 }));
    surface.position.y = y;
    surface.receiveShadow = true;
    road.add(surface);
  };
  lay(ribbon(0, LAP, -half, half - 0.02, 360), "#4a5058", ROAD_TOP);
  const dashes: Array<BufferGeometry> = [];
  const dashCount = 132;
  for (let dash = 0; dash < dashCount; dash += 1) {
    const start = (dash / dashCount) * LAP;
    dashes.push(ribbon(start, start + LAP / dashCount / 2, -0.012, 0.012, 3));
  }
  dashes.push(ribbon(0, LAP, -half + 0.035, -half + 0.055, 360));
  dashes.push(ribbon(0, LAP, half - 0.075, half - 0.055, 360));
  lay(mergeGeometries(dashes), "#eef0ec", ROAD_TOP + 0.003);
  return road;
};

const buildCurbs = (): Group => {
  const kit = new Kit();
  for (let tile = 0; tile < BOARD_SIZE; tile += 1) {
    const { center, rotation, width, isCorner } = tileFrame(tile);
    kit.within({ x: center.x, z: center.z, ry: rotation }, () => {
      if (!isCorner) {
        kit.box(0.02, 0.022, FACE_DEPTH, "#aeb3ad", {
          x: width / 2,
          y: TILE_TOP - 0.008,
          z: -ROAD_WIDTH / 2,
        });
      }
      if (tile % 10 === 9) {
        kit.box(0.02, 0.022, FACE_DEPTH, "#aeb3ad", {
          x: -width / 2,
          y: TILE_TOP - 0.008,
          z: -ROAD_WIDTH / 2,
        });
      }
    });
  }
  for (let post = 0; post < 88; post += 1) {
    const { position, heading } = roadAt((post / 88) * LAP, ROAD_WIDTH / 2 + 0.06);
    kit.within({ x: position.x, y: TILE_TOP - 0.03, z: position.z, ry: heading }, () => {
      kit.box(0.03, 0.13, 0.03, "#f6f7f4");
      kit.box(0.032, 0.025, 0.032, "#1c2126", { y: 0.08 });
    });
  }
  for (let lamp = 0; lamp < LAMPS; lamp += 1) {
    const { position, heading } = roadAt(((lamp + 0.5) / LAMPS) * LAP, ROAD_WIDTH / 2 + 0.11);
    kit.within({ x: position.x, y: TILE_TOP - 0.03, z: position.z, ry: heading }, () => {
      kit.cylinder(0.014, 0.72, "#5b636b", {}, { segments: 6 });
      kit.box(0.2, 0.014, 0.018, "#5b636b", { x: -0.09, y: 0.71 });
      kit.box(0.09, 0.016, 0.04, "#fff0c4", { x: -0.16, y: 0.694, layer: "glow" });
    });
  }
  return kit.build();
};

const buildLightPools = (): Mesh => {
  const pools = Array.from({ length: LAMPS }, (_, lamp) => {
    const { position } = roadAt(((lamp + 0.5) / LAMPS) * LAP, 0.05);
    const pool = new CircleGeometry(POOL_RADIUS, 28).rotateX(-Math.PI / 2);
    fadeOut(pool, (x, z) => 1 - Math.hypot(x, z) / POOL_RADIUS);
    return pool.translate(position.x, ROAD_TOP + 0.008, position.z);
  });
  return new Mesh(mergeGeometries(pools), materials.beam);
};

const buildCorners = (): Group => {
  const kit = new Kit();
  const corner = (tile: number, draw: () => void) => {
    const { center, rotation } = tileFrame(tile);
    kit.within({ x: center.x, y: TILE_TOP, z: center.z, ry: rotation }, draw);
  };
  corner(0, () => {
    kit.within({ x: -0.75, z: 0.725 }, () => {
      for (const z of [-0.56, 0.56]) kit.cylinder(0.03, 0.86, "#e8ebe6", { z }, { segments: 8 });
      kit.box(0.05, 0.22, 1.2, "#187a43", { y: 0.7 });
      kit.box(0.056, 0.16, 1.12, "#ffffff", { y: 0.73 });
      for (let square = 0; square < 14; square += 1) {
        kit.box(0.06, 0.075, 0.075, "#1c2126", {
          y: 0.735 + (square % 2) * 0.075,
          z: -0.49 + square * 0.075,
        });
      }
    });
  });
  corner(10, () => {
    for (const [x, z, color, ry] of [
      [-0.98, -0.9, "#9aa3ab", 0.3],
      [-1.02, -0.42, "#c9b48e", -0.1],
      [-0.55, -1.02, "#7f93a6", 1.4],
    ] as const) {
      kit.within({ x, z, ry }, () => {
        kit.box(0.2, 0.08, 0.42, color, { y: 0.05 });
        kit.box(0.17, 0.08, 0.22, "#b9d3dc", { y: 0.13, z: -0.02 });
        kit.box(0.16, 0.02, 0.18, color, { y: 0.21, z: -0.02 });
        for (const side of [-1, 1]) {
          kit.box(0.04, 0.03, 0.012, "#ff4a3d", { x: side * 0.07, y: 0.09, z: -0.212 });
          for (const wheel of [-0.13, 0.13]) {
            kit.within({ x: side * 0.1, y: 0.045, z: wheel, rz: Math.PI / 2 }, () => {
              kit.cylinder(0.042, 0.03, "#23272c", { y: -0.015 }, { segments: 10 });
            });
          }
        }
      });
    }
    for (const [x, z] of [
      [-0.14, -1.05],
      [0.08, -1],
      [-1.08, -0.02],
    ] as const) {
      kit.box(0.1, 0.012, 0.1, "#e8641b", { x, z });
      kit.cone(0.04, 0.14, "#f07f1e", { x, y: 0.01, z }, 10);
      kit.cylinder(0.026, 0.025, "#ffffff", { x, y: 0.07, z }, { top: 0.02, segments: 10 });
    }
  });
  corner(20, () => {
    pine(kit, { x: -1.02, z: -0.95 }, 1.5);
    tree(kit, { x: -0.62, z: -1.05 }, 1.3);
    pine(kit, { x: -1.06, z: -0.5 }, 1.2);
    kit.within({ x: 0.02, z: -0.98 }, () => {
      kit.box(0.34, 0.02, 0.13, "#a9764a", { y: 0.12 });
      for (const side of [-1, 1]) {
        kit.box(0.34, 0.016, 0.07, "#a9764a", { y: 0.07, z: side * 0.13 });
        kit.box(0.02, 0.12, 0.28, "#7d5636", { x: side * 0.12 });
      }
    });
  });
  corner(30, () => {
    kit.within({ x: -0.98, z: -0.98, ry: 0.78 }, () => {
      kit.box(0.4, 0.3, 0.26, "#eef0ec");
      kit.box(0.44, 0.03, 0.3, "#f0b41c", { y: 0.3 });
      kit.box(0.41, 0.05, 0.27, "#f0b41c", { y: 0.14 });
      kit.window(0.1, 0.1, { x: 0.1, y: 0.16, z: 0.136 });
      kit.box(0.08, 0.16, 0.012, "#33383d", { x: -0.1, z: 0.134 });
      kit.cylinder(0.03, 0.04, "#ffb13d", { y: 0.33, layer: "glow" }, { segments: 10 });
    });
  });
  return kit.build();
};

const buildPlaza = (): Group => {
  const kit = new Kit();
  kit.cylinder(PLAZA_RADIUS, 0.09, "#c9c4b6", {}, { segments: 64 });
  kit.cylinder(PLAZA_RADIUS - 0.08, 0.012, "#0f4c9c", { y: 0.09 }, { segments: 64 });
  kit.cylinder(PLAZA_RADIUS - 0.16, 0.012, "#ffffff", { y: 0.092 }, { segments: 64 });
  kit.cylinder(PLAZA_RADIUS - 0.21, 0.012, "#0f4c9c", { y: 0.095 }, { segments: 64 });
  const plaza = kit.build();
  plaza.position.y = GROUND;
  return plaza;
};

const buildEmblem = (texture: CanvasTexture): Mesh => {
  const emblem = new Mesh(
    new CircleGeometry(PLAZA_RADIUS - 0.24, 64).rotateX(-Math.PI / 2),
    new MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.55 }),
  );
  emblem.position.y = PLAZA_TOP + 0.003;
  emblem.receiveShadow = true;
  return emblem;
};

export const PLAZA_TOP = GROUND + 0.107;

export const buildBoard = (signs: CanvasTexture, emblem: CanvasTexture): Group => {
  const board = new Group();
  board.add(
    buildPlinth(),
    buildFaces(signs),
    buildRoad(),
    buildCurbs(),
    buildCorners(),
    buildLightPools(),
    buildPlaza(),
    buildEmblem(emblem),
  );
  return board;
};
