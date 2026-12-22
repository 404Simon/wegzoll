import { ExtrudeGeometry, Shape } from "three";
import { Kit } from "../kit.ts";
import { boat, flag, gabledHouse, palm, pine, tree } from "./details.ts";

const SAND = "#e2c795";
const HONEY = "#d2ad72";

export const sayniTeam = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.03, 1.3, "#b9b7b1");
  kit.box(0.94, 0.42, 0.62, "#f1e6d0", { x: -0.08, y: 0.03, z: -0.24 });
  kit.box(0.94, 0.4, 0.6, "#e5cda3", { x: -0.08, y: 0.45, z: -0.24 });
  for (const x of [-0.52, -0.3, -0.08, 0.14, 0.36]) {
    kit.box(0.025, 0.4, 0.015, "#7b4f33", { x, y: 0.45, z: 0.064 });
  }
  for (const y of [0.45, 0.64, 0.83]) {
    kit.box(0.94, 0.025, 0.016, "#7b4f33", { x: -0.08, y, z: 0.064 });
  }
  kit.windows(
    { width: 0.88, height: 0.2 },
    { columns: 4, rows: 1 },
    { width: 0.1, height: 0.13 },
    { x: -0.08, y: 0.47, z: 0.066 },
  );
  kit.gable(0.7, 0.34, 1, "#a8482f", { x: -0.08, y: 0.85, z: -0.24, ry: Math.PI / 2 });
  kit.box(0.82, 0.27, 0.014, "#ffe2a0", { x: -0.08, y: 0.06, z: 0.072, layer: "glow" });
  for (const x of [-0.5, -0.22, 0.06, 0.34]) {
    kit.box(0.02, 0.28, 0.02, "#33383d", { x, y: 0.05, z: 0.08 });
  }
  kit.box(0.92, 0.11, 0.05, "#c8262c", { x: -0.08, y: 0.34, z: 0.1 });
  kit.sign(
    "SAYNI TEAM · DÖNER",
    { width: 0.9, height: 0.1 },
    { ink: "#ffffff", background: "#c8262c" },
    { x: -0.08, y: 0.395, z: 0.127 },
  );
  for (let stripe = 0; stripe < 9; stripe += 1) {
    kit.box(0.1, 0.012, 0.2, stripe % 2 ? "#ffffff" : "#c8262c", {
      x: -0.49 + stripe * 0.1025,
      y: 0.31,
      z: 0.18,
      rx: 0.32,
    });
  }
  kit.within({ x: 0.52, z: 0.26, y: 0.03 }, () => {
    kit.cylinder(0.1, 0.05, "#3a3f45", {}, { segments: 12 });
    kit.cylinder(0.014, 0.74, "#c9ced2", { y: 0.05 }, { segments: 8 });
    kit.cylinder(0.075, 0.2, "#9a5a30", { y: 0.13 }, { top: 0.13, segments: 14 });
    kit.cylinder(0.13, 0.16, "#b36b39", { y: 0.33 }, { top: 0.15, segments: 14 });
    kit.cylinder(0.15, 0.1, "#8b4c28", { y: 0.49 }, { top: 0.12, segments: 14 });
    kit.cylinder(0.1, 0.03, "#e2b04a", { y: 0.59 }, { top: 0.06, segments: 14 });
    kit.ball(0.045, "#d8362f", { y: 0.65 });
    kit.box(0.05, 0.5, 0.2, "#545b62", { x: 0.17, y: 0.05 });
    kit.box(0.012, 0.42, 0.15, "#ff9a4a", { x: 0.142, y: 0.09, layer: "glow" });
  });
  for (const x of [-0.42, 0.02]) {
    kit.cylinder(0.075, 0.012, "#ffffff", { x, y: 0.15, z: 0.42 }, { segments: 12 });
    kit.cylinder(0.01, 0.13, "#7c8288", { x, y: 0.03, z: 0.42 }, { segments: 6 });
    kit.cone(0.15, 0.07, "#c8262c", { x, y: 0.32, z: 0.42 }, 8);
    kit.cylinder(0.008, 0.2, "#e8e8e4", { x, y: 0.15, z: 0.42 }, { segments: 5 });
    for (const side of [-1, 1]) {
      kit.box(0.045, 0.07, 0.045, "#8a5a34", { x: x + side * 0.12, y: 0.03, z: 0.42 });
    }
  }
  return kit;
};

export const tuebingen = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.04, 0.44, "#4f9a94", { z: 0.42, layer: "water" });
  kit.box(1.4, 0.2, 0.08, "#b5a68c", { z: 0.18 });
  kit.box(1.4, 0.18, 0.8, "#93a968", { z: -0.24 });
  const row = [
    ["#e9b7a0", 0.5],
    ["#f0dc9c", 0.58],
    ["#a9c4b4", 0.46],
    ["#e6cba6", 0.6],
    ["#d88f74", 0.5],
  ] as const;
  for (const [index, [wallColor, walls]] of row.entries()) {
    const x = -0.16 + index * 0.19;
    gabledHouse(
      kit,
      { width: 0.185, depth: 0.34, walls, roof: 0.17, wallColor, roofColor: "#a9523a" },
      { x, y: 0.18, z: -0.06 },
    );
    kit.windows(
      { width: 0.16, height: walls },
      { columns: 2, rows: 3 },
      { width: 0.036, height: 0.07 },
      { x, y: 0.2, z: 0.112 },
    );
    if (index % 2 === 1) {
      for (const y of [0.34, 0.5]) {
        kit.box(0.185, 0.014, 0.01, "#7b4f33", { x, y: y + 0.18, z: 0.113 });
      }
    }
  }
  kit.within({ x: -0.44, z: 0.06, y: 0.04 }, () => {
    kit.cylinder(0.17, 0.66, "#f2ce4b", {}, { segments: 18 });
    kit.cylinder(0.18, 0.02, "#fbf3dc", { y: 0.33 }, { segments: 18 });
    kit.cone(0.21, 0.32, "#a5492f", { y: 0.66 }, 18);
    kit.ball(0.018, "#d9b44a", { y: 0.99 });
    for (let pane = 0; pane < 5; pane += 1) {
      const angle = (pane - 2) * 0.55;
      for (const y of [0.16, 0.44]) {
        kit.window(0.055, 0.1, {
          x: Math.sin(angle) * 0.17,
          y,
          z: Math.cos(angle) * 0.17,
          ry: angle,
        });
      }
    }
  });
  kit.within({ x: 0.2, z: -0.46, y: 0.16 }, () => {
    kit.box(0.34, 0.62, 0.26, "#d8c9a8");
    kit.gable(0.26, 0.2, 0.38, "#9b4b36", { y: 0.62, ry: Math.PI / 2 });
    kit.box(0.14, 0.95, 0.14, "#e2d5b8", { x: -0.2 });
    kit.pyramid(0.17, 0.3, 0.17, "#5d6b62", { x: -0.2, y: 0.95 });
  });
  for (const [x, size] of [
    [-0.64, 1.25],
    [0.6, 1.1],
  ] as const) {
    kit.within({ x, y: 0.18, z: 0.12 }, () => {
      kit.cylinder(0.02, 0.2, "#7a5a3c", {}, { segments: 6 });
      kit.rock(0.15 * size, "#8dbb58", { y: 0.3 }, 1.15);
      kit.rock(0.12 * size, "#7fae4d", { y: 0.18, z: 0.1 }, 1.3);
    });
  }
  const punt = (x: number, z: number, ry: number) => {
    boat(kit, { x, y: 0.03, z, ry }, "#6f4b30", 0.5);
    kit.within({ x, y: 0.05, z, ry }, () => {
      kit.cylinder(0.022, 0.09, "#2f5f9f", { z: -0.16 }, { segments: 7 });
      kit.ball(0.02, "#edc6a2", { y: 0.11, z: -0.16 });
      kit.cylinder(0.005, 0.34, "#d8c08e", { x: 0.04, z: -0.18, rx: -0.2 }, { segments: 5 });
      kit.cylinder(0.02, 0.05, "#e5403a", { z: 0.04 }, { segments: 7 });
      kit.ball(0.018, "#edc6a2", { y: 0.07, z: 0.04 });
    });
  };
  punt(0.05, 0.44, 1.45);
  punt(0.5, 0.52, 1.7);
  return kit;
};

export const hohenzollern = (): Kit => {
  const kit = new Kit();
  kit.cone(0.82, 0.82, "#5f8f4a", { y: -0.06, z: -0.05 }, 11);
  kit.cylinder(0.4, 0.12, "#8c8674", { y: 0.44, z: -0.05 }, { top: 0.36, segments: 11 });
  for (let index = 0; index < 22; index += 1) {
    const angle = index * 2.4;
    const height = 0.05 + ((index * 7) % 10) * 0.035;
    const radius = 0.76 * (1 - height / 0.82) + 0.02;
    pine(
      kit,
      { x: Math.cos(angle) * radius, y: height - 0.05, z: Math.sin(angle) * radius - 0.05 },
      0.72 + (index % 3) * 0.12,
      index % 2 ? "#3d7648" : "#4b8450",
    );
  }
  const stone = "#d9cba9";
  const slate = "#48566a";
  kit.within({ y: 0.55, z: -0.05 }, () => {
    kit.cylinder(0.35, 0.14, "#c4b592", {}, { segments: 12 });
    kit.box(0.42, 0.34, 0.2, stone, { y: 0.1, z: -0.1 });
    kit.gable(0.2, 0.16, 0.44, slate, { y: 0.44, z: -0.1, ry: Math.PI / 2 });
    kit.box(0.18, 0.3, 0.3, "#e3d7b9", { x: -0.18, y: 0.1, z: 0.05 });
    kit.gable(0.18, 0.14, 0.32, slate, { x: -0.18, y: 0.4, z: 0.05 });
    kit.windows(
      { width: 0.36, height: 0.26 },
      { columns: 5, rows: 2 },
      { width: 0.03, height: 0.06 },
      { x: 0.04, y: 0.15, z: 0.004 },
    );
    for (const [x, z, radius, height] of [
      [0.24, -0.12, 0.07, 0.72],
      [-0.26, -0.14, 0.06, 0.6],
      [0.06, -0.2, 0.055, 0.8],
      [-0.1, 0.18, 0.05, 0.5],
      [0.24, 0.12, 0.055, 0.4],
      [-0.29, 0.13, 0.045, 0.44],
    ] as const) {
      kit.cylinder(radius, height, "#e3d7b9", { x, z }, { segments: 10 });
      kit.cylinder(radius * 1.25, 0.035, "#c4b592", { x, y: height - 0.02, z }, { segments: 10 });
      kit.cone(radius * 1.2, radius * 3.4, slate, { x, y: height + 0.012, z }, 10);
      kit.window(0.022, 0.05, { x, y: height * 0.72, z: z + radius });
    }
    kit.box(0.1, 0.2, 0.05, "#c4b592", { x: 0.08, y: 0.02, z: 0.33 });
    kit.box(0.05, 0.1, 0.012, "#4a3626", { x: 0.08, y: 0.03, z: 0.358 });
    flag(kit, { x: 0.06, y: 0.98, z: -0.2 }, ["#1c1c1c", "#f5c211"]);
  });
  return kit;
};

export const hejazStation = (): Kit => {
  const kit = new Kit();
  kit.box(1.36, 0.04, 1.2, "#d9caa8");
  kit.box(1.18, 0.44, 0.5, "#e9dcc0", { y: 0.04, z: -0.12 });
  for (let band = 0; band < 3; band += 1) {
    kit.box(1.186, 0.035, 0.506, "#c98d62", { y: 0.12 + band * 0.12, z: -0.12 });
  }
  kit.box(0.5, 0.64, 0.58, "#f0e5cc", { y: 0.04, z: -0.1 });
  for (let band = 0; band < 5; band += 1) {
    kit.box(0.506, 0.03, 0.586, "#c98d62", { y: 0.12 + band * 0.11, z: -0.1 });
  }
  kit.arch(0.34, 0.5, 0.03, { width: 0.22, height: 0.42 }, "#f6eed9", { y: 0.04, z: 0.205 });
  kit.box(0.22, 0.4, 0.01, "#ffe2a0", { y: 0.04, z: 0.2, layer: "glow" });
  kit.box(0.54, 0.04, 0.62, "#a86f48", { y: 0.68, z: -0.1 });
  for (let merlon = -4; merlon <= 4; merlon += 1) {
    kit.pyramid(0.05, 0.07, 0.05, "#f0e5cc", { x: merlon * 0.06, y: 0.72, z: 0.17 });
  }
  for (const side of [-1, 1]) {
    kit.arcade(0.3, 0.3, 0.02, { count: 3, width: 0.06, height: 0.2 }, "#f6eed9", {
      x: side * 0.42,
      y: 0.12,
      z: 0.142,
    });
    kit.windows(
      { width: 0.3, height: 0.24 },
      { columns: 3, rows: 1 },
      { width: 0.055, height: 0.17 },
      { x: side * 0.42, y: 0.1, z: 0.134 },
    );
    kit.box(0.36, 0.03, 0.54, "#a86f48", { x: side * 0.42, y: 0.48, z: -0.12 });
  }
  flag(kit, { x: 0, y: 0.72, z: -0.1 }, ["#0f8a4b", "#ffffff", "#1c1c1c"]);
  kit.within({ x: 0.12, y: 0.04, z: 0.46 }, () => {
    kit.box(1, 0.012, 0.016, "#7c8288", { z: 0.05 });
    kit.box(1, 0.012, 0.016, "#7c8288", { z: -0.05 });
    kit.box(0.22, 0.07, 0.1, "#2c3a34", { y: 0.05 });
    kit.within({ x: -0.08, y: 0.14, rz: Math.PI / 2 }, () => {
      kit.cylinder(0.05, 0.24, "#34463e", { y: -0.12 }, { segments: 12 });
    });
    kit.cylinder(0.02, 0.09, "#1f2925", { x: -0.15, y: 0.17 }, { top: 0.03, segments: 8 });
    kit.ball(0.024, "#d9b44a", { x: -0.02, y: 0.2 });
    kit.box(0.1, 0.15, 0.12, "#34463e", { x: 0.11, y: 0.09 });
    kit.box(0.13, 0.015, 0.14, "#b3392f", { x: 0.11, y: 0.24 });
    for (const x of [-0.16, -0.06, 0.05, 0.13]) {
      kit.within({ x, y: 0.045, z: 0.06, rx: Math.PI / 2 }, () => {
        kit.cylinder(0.035, 0.014, "#b3392f", {}, { segments: 10 });
      });
    }
  });
  palm(kit, { x: -0.6, y: 0.04, z: 0.32 }, 1.25);
  palm(kit, { x: 0.62, y: 0.04, z: 0.24 }, 1.05);
  return kit;
};

export const bosra = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.03, 1.3, SAND);
  const basalt = "#6f6a66";
  const steps = 7;
  for (let step = 0; step < steps; step += 1) {
    const inner = 0.24 + step * 0.055;
    kit.add(halfRing(inner, inner + 0.058, 0.06 + step * 0.062), step % 2 ? "#87807a" : "#7a746f", {
      y: 0.03,
      z: 0.08,
    });
  }
  for (let column = 0; column < 13; column += 1) {
    const angle = Math.PI + (column / 12) * Math.PI;
    const place = { x: Math.cos(angle) * 0.62, z: 0.08 + Math.sin(angle) * 0.62, y: 0.03 };
    kit.cylinder(0.02, 0.6, "#cbbfa8", place, { segments: 7 });
  }
  kit.add(halfRing(0.59, 0.65, 0.04), "#b9ad96", { y: 0.62, z: 0.08 });
  kit.box(1.04, 0.05, 0.2, "#a49a87", { y: 0.03, z: 0.22 });
  kit.box(1.1, 0.42, 0.07, basalt, { y: 0.03, z: 0.38 });
  for (let column = -4; column <= 4; column += 1) {
    const x = column * 0.115;
    kit.cylinder(0.018, 0.32, "#e6dcc8", { x, y: 0.08, z: 0.3 }, { segments: 8 });
    kit.box(0.05, 0.02, 0.05, "#e6dcc8", { x, y: 0.4, z: 0.3 });
  }
  kit.box(1.06, 0.035, 0.09, "#cbbfa8", { y: 0.42, z: 0.32 });
  for (const x of [-0.56, 0.56]) {
    kit.box(0.2, 0.62, 0.26, "#7a746f", { x, y: 0.03, z: 0.34 });
    kit.box(0.23, 0.05, 0.29, "#8d867f", { x, y: 0.62, z: 0.34 });
    kit.window(0.05, 0.09, { x, y: 0.36, z: 0.474 });
  }
  palm(kit, { x: -0.6, y: 0.03, z: 0.58 }, 0.9);
  palm(kit, { x: 0.4, y: 0.03, z: 0.58 }, 0.8);
  return kit;
};

export const norias = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.04, 1.3, "#c9b482");
  kit.box(1.4, 0.03, 0.56, "#5a9c8c", { z: 0.14, y: 0.025, layer: "water" });
  kit.arcade(1.38, 0.62, 0.1, { count: 6, width: 0.14, height: 0.42 }, HONEY, {
    y: 0.03,
    z: -0.42,
  });
  kit.box(1.4, 0.05, 0.14, "#b8925a", { y: 0.65, z: -0.42 });
  for (const x of [-0.36, 0.42]) {
    for (const z of [-0.06, 0.24]) {
      kit.prism(taperedPier(x > 0 ? 0.3 : 0.42), 0.06, "#bf9a62", { x, y: 0.03, z });
    }
  }
  gabledHouse(
    kit,
    {
      width: 0.24,
      depth: 0.2,
      walls: 0.24,
      roof: 0.07,
      wallColor: "#e5d3a9",
      roofColor: "#a8794b",
    },
    { x: 0.04, y: 0.04, z: -0.2 },
  );
  palm(kit, { x: -0.6, y: 0.04, z: 0.5 }, 1.15);
  palm(kit, { x: 0.02, y: 0.04, z: 0.55 }, 0.95);
  palm(kit, { x: 0.62, y: 0.04, z: 0.52 }, 1.1);
  return kit;
};

export const aleppo = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.03, 1.3, SAND);
  kit.cylinder(0.68, 0.42, "#d3b57c", { z: -0.08 }, { top: 0.5, segments: 20 });
  kit.cylinder(0.5, 0.2, "#d9bd88", { y: 0.42, z: -0.08 }, { segments: 20 });
  for (let merlon = 0; merlon < 30; merlon += 1) {
    const angle = (merlon / 30) * Math.PI * 2;
    kit.box(0.05, 0.05, 0.03, "#e2c997", {
      x: Math.sin(angle) * 0.49,
      y: 0.62,
      z: -0.08 + Math.cos(angle) * 0.49,
      ry: angle,
    });
  }
  for (let tower = 0; tower < 7; tower += 1) {
    const angle = 0.75 + (tower / 6) * (Math.PI * 2 - 1.5);
    const place = { x: Math.sin(angle) * 0.49, z: -0.08 + Math.cos(angle) * 0.49, ry: angle };
    kit.box(0.14, 0.34, 0.12, HONEY, { ...place, y: 0.38 });
    kit.box(0.16, 0.035, 0.14, "#e2c997", { ...place, y: 0.72 });
  }
  kit.within({ z: 0.38 }, () => {
    kit.box(0.32, 0.66, 0.2, HONEY, { y: 0.24 });
    kit.box(0.36, 0.05, 0.24, "#e2c997", { y: 0.9 });
    for (let merlon = -2; merlon <= 2; merlon += 1) {
      kit.box(0.04, 0.05, 0.24, "#e2c997", { x: merlon * 0.075, y: 0.95 });
    }
    kit.box(0.14, 0.26, 0.012, "#4a3626", { y: 0.44, z: 0.102 });
    kit.windows(
      { width: 0.26, height: 0.12 },
      { columns: 3, rows: 1 },
      { width: 0.03, height: 0.08 },
      { y: 0.74, z: 0.102 },
    );
  });
  kit.within({ z: 0.52, y: 0.03, rx: 0 }, () => {
    kit.prism(rampOutline(), 0.16, "#c7a468", { ry: -Math.PI / 2 });
  });
  kit.within({ x: 0.12, y: 0.6, z: -0.2 }, () => {
    kit.box(0.24, 0.12, 0.2, "#ead7ab");
    kit.dome(0.08, "#cfb27a", { y: 0.12 });
    kit.box(0.07, 0.42, 0.07, "#ead7ab", { x: -0.2 });
    kit.box(0.09, 0.02, 0.09, HONEY, { x: -0.2, y: 0.34 });
    kit.dome(0.03, "#cfb27a", { x: -0.2, y: 0.42 }, 1.4);
  });
  palm(kit, { x: -0.58, y: 0.03, z: 0.54 }, 0.9);
  tree(kit, { x: 0.58, y: 0.03, z: 0.55 }, 0.9, "#8a9a55");
  return kit;
};

const taperedPier = (height: number): Shape => {
  const outline = new Shape();
  outline.moveTo(-height * 0.75, 0);
  outline.lineTo(height * 0.75, 0);
  outline.lineTo(0.05, height);
  outline.lineTo(-0.05, height);
  outline.closePath();
  return outline;
};

const rampOutline = (): Shape => {
  const outline = new Shape();
  outline.moveTo(0.14, 0);
  outline.lineTo(-0.06, 0);
  outline.lineTo(-0.06, 0.42);
  outline.closePath();
  return outline;
};

const halfRing = (inner: number, outer: number, height: number) => {
  const outline = new Shape();
  outline.absarc(0, 0, outer, 0, Math.PI, false);
  outline.absarc(0, 0, inner, Math.PI, 0, true);
  outline.closePath();
  return new ExtrudeGeometry(outline, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 22,
  }).rotateX(-Math.PI / 2);
};
