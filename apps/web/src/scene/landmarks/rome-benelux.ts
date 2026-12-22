import { CylinderGeometry, LatheGeometry, Vector2 } from "three";
import { Kit } from "../kit.ts";
import { boat, cypress, flag, gabledHouse, tree } from "./details.ts";

const TRAVERTINE = "#e4d3b2";

export const coppede = (): Kit => {
  const kit = new Kit();
  kit.cylinder(0.62, 0.03, "#d8cbb3", { z: 0.1 }, { segments: 28 });
  for (const side of [-1, 1]) {
    kit.within({ x: side * 0.46, z: -0.28 }, () => {
      kit.box(0.42, 0.72, 0.5, "#e7cfa3");
      kit.box(0.46, 0.04, 0.54, "#c9a877", { y: 0.36 });
      kit.box(0.48, 0.05, 0.56, "#b98f5f", { y: 0.72 });
      kit.pyramid(0.46, 0.16, 0.54, "#b45f3c", { y: 0.77 });
      kit.windows(
        { width: 0.36, height: 0.62 },
        { columns: 2, rows: 2 },
        { width: 0.08, height: 0.15 },
        { y: 0.06, z: 0.255 },
      );
      kit.within({ x: side * 0.12, z: 0.16 }, () => {
        kit.box(0.2, 0.96, 0.2, "#efdcb8");
        kit.arcade(0.22, 0.17, 0.22, { count: 1, width: 0.12, height: 0.13 }, "#d6b683", {
          y: 0.96,
        });
        kit.pyramid(0.25, 0.2, 0.25, "#a5502f", { y: 1.13 });
      });
    });
  }
  kit.arch(0.52, 0.66, 0.26, { width: 0.32, height: 0.5 }, "#ecd9b4", { z: -0.2 });
  kit.box(0.56, 0.05, 0.32, "#c9a877", { y: 0.66, z: -0.2 });
  kit.within({ y: 0.36, z: -0.05 }, () => {
    kit.cylinder(0.004, 0.14, "#3a3a3a", {}, { segments: 5 });
    kit.ring(0.06, 0.008, "#3a3a3a", { rx: Math.PI / 2 });
    kit.ball(0.03, "#ffe2a0", { layer: "glow" });
  });
  kit.within({ z: 0.34 }, () => {
    kit.cylinder(0.24, 0.07, "#d9c8a4", {}, { segments: 20 });
    kit.cylinder(0.21, 0.012, "#7cc4d8", { y: 0.066, layer: "water" }, { segments: 20 });
    kit.cylinder(0.05, 0.13, TRAVERTINE, { y: 0.06 }, { top: 0.035 });
    kit.cylinder(0.07, 0.03, TRAVERTINE, { y: 0.18 }, { top: 0.12 });
    for (let frog = 0; frog < 4; frog += 1) {
      const angle = (frog / 4) * Math.PI * 2 + 0.4;
      kit.ball(0.024, "#6d8a4c", { x: Math.cos(angle) * 0.2, y: 0.085, z: Math.sin(angle) * 0.2 });
    }
  });
  return kit;
};

export const colosseum = (): Kit => {
  const kit = new Kit();
  kit.add(ellipseDisc(0.68, 0.6), "#d8c7a2", { y: 0.012 });
  const levels = 3;
  const bays = 26;
  const isRuined = (angle: number) => angle > 0.15 && angle < 1.75;
  for (let level = 0; level < levels + 1; level += 1) {
    for (let bay = 0; bay < bays; bay += 1) {
      const angle = (bay / bays) * Math.PI * 2;
      if (level >= 2 && isRuined(angle)) continue;
      const place = {
        x: Math.sin(angle) * 0.62,
        z: Math.cos(angle) * 0.53,
        y: 0.02 + level * 0.19,
        ry: angle,
      };
      if (level === levels) {
        kit.box(0.158, 0.15, 0.05, "#dcc7a0", place);
        if (bay % 2 === 0) {
          kit.within(place, () => kit.window(0.03, 0.05, { y: 0.05, z: 0.028 }));
        }
      } else {
        kit.arcade(0.158, 0.17, 0.07, { count: 1, width: 0.082, height: 0.125 }, TRAVERTINE, place);
        kit.box(0.162, 0.022, 0.09, "#cbb487", { ...place, y: place.y + 0.168 });
      }
    }
  }
  for (let tier = 0; tier < 3; tier += 1) {
    for (let bay = 0; bay < 22; bay += 1) {
      const angle = (bay / 22) * Math.PI * 2;
      kit.box(0.16, 0.34 - tier * 0.1, 0.09, tier % 2 ? "#cdb68b" : "#d9c59b", {
        x: Math.sin(angle) * (0.52 - tier * 0.09),
        z: Math.cos(angle) * (0.44 - tier * 0.08),
        y: 0.02,
        ry: angle,
      });
    }
  }
  kit.add(ellipseDisc(0.3, 0.24), "#e6c98d", { y: 0.05 });
  for (let wall = -2; wall <= 2; wall += 1) {
    kit.box(0.02, 0.07, 0.34 - Math.abs(wall) * 0.06, "#bda274", { x: wall * 0.09, y: 0.05 });
  }
  cypress(kit, { x: -0.62, z: 0.56 }, 1);
  cypress(kit, { x: 0.63, z: 0.52 }, 0.85);
  return kit;
};

export const dinant = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.05, 0.34, "#5aa7c4", { z: 0.46, layer: "water" });
  kit.box(1.4, 0.09, 0.08, "#a9a08d", { z: 0.26 });
  for (const [x, height, width] of [
    [-0.5, 0.82, 0.5],
    [-0.12, 0.95, 0.42],
    [0.25, 0.9, 0.46],
    [0.56, 0.74, 0.34],
  ] as const) {
    kit.cylinder(
      width * 0.62,
      height * 1.02,
      x > 0 ? "#9d968a" : "#a8a194",
      { x, z: -0.36, ry: x * 3 },
      { top: width * 0.46, segments: 7 },
    );
  }
  kit.box(1.02, 0.16, 0.3, "#b8b0a0", { x: 0.03, y: 0.9, z: -0.38 });
  kit.box(1.08, 0.04, 0.34, "#8d8678", { x: 0.03, y: 1.05, z: -0.38 });
  kit.box(0.34, 0.12, 0.2, "#c5bdab", { x: -0.22, y: 1.08, z: -0.38 });
  kit.gable(0.22, 0.08, 0.36, "#4d5661", { x: -0.22, y: 1.2, z: -0.38, ry: Math.PI / 2 });
  flag(kit, { x: 0.42, y: 1.08, z: -0.38 }, ["#1c1c1c", "#f7d117", "#d8232a"]);
  kit.within({ x: 0.05, z: 0.02 }, () => {
    kit.box(0.34, 0.4, 0.34, "#a7a5a2");
    kit.gable(0.34, 0.2, 0.36, "#4b5663", { y: 0.4 });
    kit.box(0.17, 0.62, 0.15, "#b4b1ac", { z: 0.15 });
    kit.window(0.05, 0.2, { y: 0.3, z: 0.228 });
    kit.cylinder(0.085, 0.05, "#4b5663", { y: 0.62, z: 0.15 }, { segments: 8 });
    kit.add(onion(), "#56616e", { y: 0.74, z: 0.15 });
    kit.cylinder(0.02, 0.09, "#56616e", { y: 0.85, z: 0.15 }, { segments: 6 });
    kit.cone(0.018, 0.12, "#c9a94a", { y: 0.93, z: 0.15 }, 6);
  });
  const fronts = ["#e9d9b8", "#d98f6b", "#b9cbd4", "#e8c26c", "#c86f56"];
  for (const [index, wallColor] of fronts.entries()) {
    const x = [-0.58, -0.4, -0.22, 0.34, 0.53][index] ?? 0;
    gabledHouse(
      kit,
      { width: 0.17, depth: 0.2, walls: 0.24, roof: 0.1, wallColor, roofColor: "#4d5661" },
      { x, z: 0.12 },
    );
    kit.windows(
      { width: 0.14, height: 0.2 },
      { columns: 2, rows: 2 },
      { width: 0.032, height: 0.05 },
      { x, y: 0.02, z: 0.222 },
    );
  }
  boat(kit, { x: -0.3, y: 0.045, z: 0.47, ry: 1.4 }, "#c6453a");
  return kit;
};

export const giethoorn = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.05, 1.3, "#7fb35a");
  kit.box(0.34, 0.02, 1.3, "#4f9fb8", { x: 0.02, y: 0.042, layer: "water" });
  kit.box(1.4, 0.021, 0.2, "#4f9fb8", { z: 0.5, y: 0.0415, layer: "water" });
  const thatch = (x: number, z: number, ry: number) => {
    kit.within({ x, z, y: 0.05, ry }, () => {
      kit.box(0.36, 0.2, 0.44, "#b86a4c");
      kit.gable(0.36, 0.3, 0.44, "#8f7a57", { y: 0.2 });
      for (const side of [-1, 1]) {
        kit.within({ y: 0.52, rz: side * -1.02 }, () => {
          kit.box(0.42, 0.06, 0.52, "#9b8560", { x: side * 0.19, y: -0.035 });
        });
      }
      kit.box(0.07, 0.03, 0.5, "#6f5d42", { y: 0.51 });
      kit.box(0.06, 0.12, 0.06, "#a45a40", { y: 0.5, z: -0.12 });
      kit.windows(
        { width: 0.3, height: 0.18 },
        { columns: 2, rows: 1 },
        { width: 0.08, height: 0.09 },
        { y: 0.03, z: 0.222 },
      );
      kit.box(0.3, 0.012, 0.02, "#f4f4ef", { y: 0.19, z: 0.225 });
    });
  };
  thatch(-0.45, -0.32, 0.12);
  thatch(0.47, -0.4, -0.2);
  thatch(0.46, 0.2, -0.1);
  kit.within({ x: 0.02, z: 0.06 }, () => {
    for (let plank = -5; plank <= 5; plank += 1) {
      const t = plank / 5;
      const y = 0.09 + 0.13 * (1 - t * t);
      kit.box(0.066, 0.018, 0.15, "#c79f6b", { x: t * 0.32, y, rz: -t * -0.75 * -1 });
      if (plank % 2 === 0) {
        for (const side of [-1, 1]) {
          kit.box(0.014, 0.09, 0.014, "#f2efe6", { x: t * 0.32, y, z: side * 0.07 });
        }
      }
    }
  });
  boat(kit, { x: 0.02, y: 0.065, z: -0.42, ry: 0.1 }, "#3b6ea8");
  boat(kit, { x: -0.36, y: 0.065, z: 0.5, ry: 1.5 }, "#e9e4d4");
  tree(kit, { x: -0.55, y: 0.05, z: 0.12 }, 1.2);
  tree(kit, { x: 0.24, y: 0.05, z: -0.1 }, 0.9, "#6cab4e");
  for (const [x, z, color] of [
    [-0.28, 0.28, "#e85d75"],
    [-0.36, 0.3, "#f5b83d"],
    [-0.44, 0.28, "#e85d75"],
    [0.3, 0.36, "#f5b83d"],
  ] as const) {
    kit.rock(0.04, color, { x, y: 0.075, z });
  }
  return kit;
};

export const amsterdam = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.04, 0.5, "#417f95", { z: 0.38, layer: "water" });
  kit.box(1.4, 0.1, 0.14, "#a08d78", { z: 0.1 });
  const houses = [
    { color: "#8c3f33", width: 0.2, height: 0.72, gable: "step" },
    { color: "#d9cbb0", width: 0.18, height: 0.8, gable: "bell" },
    { color: "#3d4a46", width: 0.21, height: 0.68, gable: "step" },
    { color: "#b5673c", width: 0.18, height: 0.84, gable: "neck" },
    { color: "#6e2f35", width: 0.2, height: 0.74, gable: "bell" },
    { color: "#c79a5b", width: 0.19, height: 0.78, gable: "step" },
    { color: "#54616b", width: 0.18, height: 0.7, gable: "neck" },
  ] as const;
  let x = -0.68;
  for (const { color, width, height, gable } of houses) {
    kit.within({ x: x + width / 2, z: -0.22, y: 0.04 }, () => {
      kit.box(width - 0.008, height, 0.46, color);
      kit.gable(width - 0.02, 0.17, 0.42, "#5d4038", { y: height, z: -0.02 });
      if (gable === "step") {
        for (let step = 0; step < 4; step += 1) {
          kit.box(width * (1 - step * 0.24), 0.055, 0.03, color, {
            y: height + step * 0.05,
            z: 0.215,
          });
        }
      } else {
        kit.box(width * 0.52, 0.2, 0.03, color, { y: height, z: 0.215 });
        kit.add(roundCap(width * 0.27), "#f1ece0", { y: height + 0.2, z: 0.215 });
        if (gable === "bell") {
          kit.box(width * 0.86, 0.05, 0.03, color, { y: height, z: 0.215 });
        }
      }
      kit.box(width - 0.01, 0.016, 0.02, "#f1ece0", { y: height - 0.01, z: 0.235 });
      kit.windows(
        { width: width - 0.02, height: height - 0.14 },
        { columns: 2, rows: 4 },
        { width: 0.046, height: 0.095 },
        { y: 0.13, z: 0.233 },
      );
      kit.box(0.05, 0.11, 0.012, "#26433a", { x: -width * 0.22, z: 0.234 });
      kit.box(0.012, 0.012, 0.08, "#2b2b2b", { y: height + 0.13, z: 0.26 });
    });
    x += width + 0.004;
  }
  tree(kit, { x: -0.42, y: 0.1, z: 0.1 }, 0.95);
  tree(kit, { x: 0.12, y: 0.1, z: 0.1 }, 0.85, "#79ad52");
  tree(kit, { x: 0.56, y: 0.1, z: 0.1 }, 1);
  kit.within({ x: 0.36, y: 0.035, z: 0.42 }, () => {
    kit.box(0.46, 0.07, 0.17, "#24503f");
    kit.box(0.34, 0.09, 0.13, "#efe7d2", { y: 0.07 });
    kit.box(0.37, 0.014, 0.15, "#a33d32", { y: 0.16 });
    kit.windows(
      { width: 0.32, height: 0.08 },
      { columns: 4, rows: 1 },
      { width: 0.045, height: 0.045 },
      { y: 0.075, z: 0.07 },
    );
  });
  boat(kit, { x: -0.34, y: 0.035, z: 0.46, ry: 1.7 }, "#8a5a34", 0.4);
  return kit;
};

export const antwerpStation = (): Kit => {
  const kit = new Kit();
  kit.box(1.36, 0.05, 1.2, "#c9c3b6");
  const stone = "#ded2ba";
  kit.box(1.24, 0.42, 0.44, stone, { y: 0.05, z: -0.1 });
  kit.box(1.28, 0.03, 0.48, "#b9a98a", { y: 0.47, z: -0.1 });
  kit.arch(0.52, 0.62, 0.1, { width: 0.36, height: 0.5 }, "#e9dec8", { y: 0.05, z: 0.16 });
  kit.box(0.36, 0.48, 0.02, "#ffe2a0", { y: 0.05, z: 0.13, layer: "glow" });
  for (let bar = -1; bar <= 1; bar += 1) {
    kit.box(0.012, 0.46, 0.016, "#5b6a63", { x: bar * 0.09, y: 0.05, z: 0.145 });
  }
  kit.box(0.56, 0.05, 0.14, "#b9a98a", { y: 0.67, z: 0.16 });
  kit.box(0.6, 0.2, 0.5, "#d3c6aa", { y: 0.5, z: -0.1 });
  kit.cylinder(0.27, 0.14, stone, { y: 0.7, z: -0.1 }, { segments: 16 });
  for (let pane = 0; pane < 12; pane += 1) {
    const angle = (pane / 12) * Math.PI * 2;
    kit.window(0.06, 0.08, {
      x: Math.sin(angle) * 0.268,
      y: 0.73,
      z: -0.1 + Math.cos(angle) * 0.268,
      ry: angle,
    });
  }
  kit.dome(0.28, "#6f8f86", { y: 0.84, z: -0.1 }, 1.05);
  kit.cylinder(0.07, 0.12, stone, { y: 1.12, z: -0.1 }, { segments: 10 });
  kit.dome(0.075, "#6f8f86", { y: 1.24, z: -0.1 }, 1.3);
  kit.cone(0.012, 0.14, "#d9b44a", { y: 1.33, z: -0.1 }, 6);
  for (const x of [-0.56, -0.34, 0.34, 0.56]) {
    kit.box(0.13, 0.62, 0.13, "#e6dac2", { x, y: 0.05, z: 0.12 });
    kit.dome(0.07, "#6f8f86", { x, y: 0.67, z: 0.12 }, 1.2);
    kit.cone(0.01, 0.1, "#d9b44a", { x, y: 0.74, z: 0.12 }, 6);
    kit.window(0.06, 0.24, { x, y: 0.18, z: 0.19 });
  }
  kit.add(barrel(0.42, 0.42), "#7d9aa0", { y: 0.3, z: -0.44 });
  kit.within({ z: 0.45 }, () => {
    for (const x of [-0.4, 0.4]) tree(kit, { x, y: 0.05 }, 0.7);
  });
  return kit;
};

export const kinderdijk = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.05, 1.3, "#86b45c");
  kit.box(1.4, 0.02, 0.36, "#4f9fb8", { z: 0.32, y: 0.042, layer: "water" });
  const mill = (x: number, z: number, scale: number) => {
    kit.within({ x, z, y: 0.05 }, () => {
      kit.cylinder(0.17 * scale, 0.14 * scale, "#7a5141", {}, { segments: 8 });
      kit.cylinder(
        0.165 * scale,
        0.5 * scale,
        "#8d7450",
        { y: 0.14 * scale },
        { top: 0.1 * scale, segments: 8 },
      );
      kit.cylinder(0.19 * scale, 0.02 * scale, "#e9e3d2", { y: 0.14 * scale }, { segments: 8 });
      kit.dome(0.115 * scale, "#4c3b2d", { y: 0.63 * scale }, 1);
      kit.window(0.05 * scale, 0.07 * scale, { y: 0.28 * scale, z: 0.142 * scale });
      kit.box(0.06 * scale, 0.1 * scale, 0.012, "#2f6047", { y: 0.02, z: 0.168 * scale });
    });
  };
  mill(0.36, -0.12, 1.25);
  mill(-0.48, -0.46, 0.72);
  mill(-0.02, -0.52, 0.6);
  for (let reed = 0; reed < 12; reed += 1) {
    kit.cone(
      0.012,
      0.13,
      "#a4b35c",
      { x: -0.62 + reed * 0.11, y: 0.045, z: 0.16 + (reed % 3) * 0.02 },
      4,
    );
  }
  boat(kit, { x: -0.3, y: 0.065, z: 0.34, ry: 1.55 }, "#e9e4d4");
  return kit;
};

const ellipseDisc = (width: number, depth: number) =>
  new CylinderGeometry(1, 1, 0.024, 36).scale(width, 1, depth);

const onion = () =>
  new LatheGeometry(
    [
      [0.05, -0.08],
      [0.105, -0.03],
      [0.115, 0.02],
      [0.08, 0.08],
      [0.03, 0.12],
      [0, 0.14],
    ].map(([x, y]) => new Vector2(x, y)),
    12,
  );

const roundCap = (radius: number) =>
  new CylinderGeometry(radius, radius, 0.03, 14, 1, false, Math.PI / 2, Math.PI)
    .rotateX(-Math.PI / 2)
    .rotateZ(0);

const barrel = (radius: number, length: number) =>
  new CylinderGeometry(radius, radius, length, 18, 1, false, -Math.PI / 2, Math.PI)
    .rotateX(-Math.PI / 2)
    .scale(1, 0.8, 1);
