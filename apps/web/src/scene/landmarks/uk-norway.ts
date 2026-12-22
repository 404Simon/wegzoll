import { Shape } from "three";
import { Kit } from "../kit.ts";
import { boat, cypress, flag, gabledHouse, palm, pine, tree } from "./details.ts";

export const portmeirion = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.03, 1.3, "#86b35c");
  kit.rock(0.6, "#6f9c50", { x: 0.1, y: 0, z: -0.42 }, 0.5);
  kit.cylinder(0.36, 0.02, "#d8ccb2", { x: 0, y: 0.025, z: 0.28 }, { segments: 24 });
  kit.box(0.42, 0.03, 0.2, "#a8a293", { y: 0.025, z: 0.28 });
  kit.box(0.36, 0.012, 0.14, "#5fb0c4", { y: 0.05, z: 0.28, layer: "water" });
  kit.within({ x: 0, y: 0.18, z: -0.3 }, () => {
    kit.cylinder(0.2, 0.32, "#f3ead3", {}, { segments: 8 });
    kit.cylinder(0.22, 0.03, "#e2b7a2", { y: 0.32 }, { segments: 8 });
    for (let pane = 0; pane < 8; pane += 1) {
      const angle = (pane / 8) * Math.PI * 2 + Math.PI / 8;
      kit.window(0.06, 0.14, {
        x: Math.sin(angle) * 0.187,
        y: 0.1,
        z: Math.cos(angle) * 0.187,
        ry: angle,
      });
    }
    kit.dome(0.2, "#5f9b8d", { y: 0.35 }, 1);
    kit.cylinder(0.04, 0.07, "#f3ead3", { y: 0.54 }, { segments: 8 });
    kit.dome(0.045, "#d9b44a", { y: 0.61 }, 1.2);
  });
  kit.within({ x: -0.46, y: 0.06, z: -0.2 }, () => {
    kit.box(0.2, 0.98, 0.2, "#e9a98f");
    kit.arcade(0.22, 0.2, 0.22, { count: 1, width: 0.1, height: 0.16 }, "#f6e3cf", { y: 0.98 });
    kit.pyramid(0.25, 0.2, 0.25, "#a5523b", { y: 1.18 });
    kit.ball(0.02, "#d9b44a", { y: 1.4 });
    kit.window(0.05, 0.1, { y: 0.34, z: 0.102 });
    kit.window(0.05, 0.1, { y: 0.64, z: 0.102 });
  });
  const cottages = [
    { x: 0.42, z: -0.22, wallColor: "#7fb7cf", walls: 0.34 },
    { x: 0.58, z: 0.04, wallColor: "#f2d06b", walls: 0.28 },
    { x: -0.56, z: 0.12, wallColor: "#e58f7b", walls: 0.26 },
    { x: 0.34, z: -0.52, wallColor: "#f6efdf", walls: 0.56 },
  ];
  for (const { x, z, wallColor, walls } of cottages) {
    gabledHouse(
      kit,
      { width: 0.22, depth: 0.22, walls, roof: 0.13, wallColor, roofColor: "#6a7a86" },
      { x, y: 0.04, z },
    );
    kit.windows(
      { width: 0.18, height: walls },
      { columns: 2, rows: 2 },
      { width: 0.04, height: 0.06 },
      { x, y: 0.04, z: z + 0.112 },
    );
  }
  for (const side of [-1, 1]) {
    for (const z of [0.12, 0.28, 0.44]) {
      kit.cylinder(0.022, 0.16, "#f6efdf", { x: side * 0.32, y: 0.03, z }, { segments: 8 });
    }
    kit.box(0.05, 0.03, 0.4, "#e2b7a2", { x: side * 0.32, y: 0.19, z: 0.28 });
  }
  palm(kit, { x: -0.24, y: 0.03, z: 0.54 }, 0.85);
  palm(kit, { x: 0.52, y: 0.03, z: 0.46 }, 0.95);
  cypress(kit, { x: -0.24, y: 0.14, z: -0.42 }, 1.1);
  cypress(kit, { x: 0.18, y: 0.14, z: -0.56 }, 1);
  return kit;
};

export const glenfinnan = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.04, 1.3, "#7d9a55");
  kit.rock(0.5, "#6c8a50", { x: -0.5, y: 0.02, z: -0.5 }, 0.95);
  kit.rock(0.52, "#7a8f58", { x: 0.45, y: 0.02, z: -0.56 }, 0.8);
  kit.rock(0.3, "#8e7c86", { x: 0.02, y: 0.02, z: -0.58 }, 1);
  kit.box(0.16, 0.012, 0.9, "#5a9fb5", { x: 0.08, y: 0.034, z: 0.22, ry: 0.4, layer: "water" });
  const arches = 9;
  const point = (t: number) => ({ x: -0.66 + t * 1.32, z: 0.24 - Math.sin(t * Math.PI) * 0.34 });
  for (let index = 0; index < arches; index += 1) {
    const from = point(index / arches);
    const to = point((index + 1) / arches);
    const span = Math.hypot(to.x - from.x, to.z - from.z);
    const place = {
      x: (from.x + to.x) / 2,
      z: (from.z + to.z) / 2,
      ry: -Math.atan2(to.z - from.z, to.x - from.x),
    };
    kit.arch(span * 1.03, 0.6, 0.11, { width: span * 0.68, height: 0.52 }, "#c3beb2", {
      ...place,
      y: 0.03,
    });
    kit.box(span * 1.05, 0.035, 0.15, "#aaa497", { ...place, y: 0.62 });
    for (const side of [-1, 1]) {
      kit.within({ ...place, y: 0.655 }, () => {
        kit.box(span * 1.05, 0.03, 0.014, "#c3beb2", { z: side * 0.066 });
      });
    }
  }
  const carriage = (t: number, color: string, length: number, isEngine = false) => {
    const here = point(t);
    const ahead = point(t + 0.02);
    const ry = -Math.atan2(ahead.z - here.z, ahead.x - here.x);
    kit.within({ x: here.x, y: 0.665, z: here.z, ry }, () => {
      if (!isEngine) {
        kit.box(length, 0.1, 0.08, color, { y: 0.02 });
        kit.box(length * 0.96, 0.016, 0.086, "#d9d4c6", { y: 0.12 });
        kit.windows(
          { width: length * 0.9, height: 0.06 },
          { columns: 4, rows: 1 },
          { width: 0.026, height: 0.035 },
          { y: 0.05, z: 0.042 },
        );
        return;
      }
      kit.within({ y: 0.075, rz: Math.PI / 2 }, () => {
        kit.cylinder(0.042, 0.17, "#26282b", { y: -0.12 }, { segments: 12 });
      });
      kit.box(0.2, 0.025, 0.09, "#b3392f", { y: 0.012 });
      kit.box(0.07, 0.12, 0.09, "#26282b", { x: -0.075, y: 0.02 });
      kit.cylinder(0.014, 0.05, "#26282b", { x: 0.085, y: 0.11 }, { top: 0.02, segments: 8 });
    });
  };
  carriage(0.66, "#7c2430", 0.2, true);
  for (const t of [0.5, 0.345, 0.19]) carriage(t, "#7c2430", 0.19);
  for (const [x, z, size] of [
    [-0.6, 0.5, 1.1],
    [-0.44, 0.56, 0.9],
    [0.56, 0.52, 1.15],
    [0.4, 0.44, 0.85],
    [-0.62, -0.1, 1],
  ] as const) {
    pine(kit, { x, y: 0.03, z }, size, "#40714a");
  }
  return kit;
};

export const towerBridge = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.05, 1.3, "#4b8197", { layer: "water" });
  const stone = "#d2c5a8";
  const blue = "#4f9ccb";
  for (const side of [-1, 1]) {
    kit.within({ x: side * 0.33, y: 0.02 }, () => {
      kit.box(0.3, 0.16, 0.46, "#a79f8d");
      kit.arch(0.22, 0.86, 0.28, { width: 0.001, height: 0.002 }, stone, { y: 0.16 });
      kit.box(0.24, 0.025, 0.3, "#b3a586", { y: 0.52 });
      kit.box(0.24, 0.025, 0.3, "#b3a586", { y: 0.78 });
      kit.windows(
        { width: 0.18, height: 0.56 },
        { columns: 2, rows: 3 },
        { width: 0.035, height: 0.09 },
        { y: 0.42, z: 0.142 },
      );
      kit.box(0.1, 0.19, 0.01, "#5a5346", { y: 0.2, z: 0.142 });
      for (const x of [-1, 1]) {
        for (const z of [-1, 1]) {
          kit.cylinder(
            0.03,
            0.96,
            "#dccfb2",
            { x: x * 0.11, y: 0.16, z: z * 0.14 },
            { segments: 8 },
          );
          kit.cone(0.035, 0.13, "#5d6a75", { x: x * 0.11, y: 1.12, z: z * 0.14 }, 8);
        }
      }
      kit.pyramid(0.22, 0.32, 0.28, "#5d6a75", { y: 1.02 });
      kit.cone(0.01, 0.1, "#d9b44a", { y: 1.33 }, 6);
    });
    kit.box(0.27, 0.035, 0.24, "#e8e6df", { x: side * 0.57, y: 0.28 });
    for (const z of [-0.12, 0.12]) {
      kit.within({ x: side * 0.44, y: 0.68, z, rz: side * -0.95 }, () => {
        kit.box(0.025, 0.02, 0.018, blue);
        kit.box(0.42, 0.028, 0.02, blue, { x: side * 0.2 });
      });
      for (const x of [0.5, 0.57, 0.64]) {
        kit.box(0.01, 0.2 - (x - 0.5) * 1.2, 0.01, "#ffffff", { x: side * x, y: 0.31, z });
      }
    }
    kit.box(0.09, 0.42, 0.28, stone, { x: side * 0.67, y: 0.02 });
    kit.pyramid(0.1, 0.09, 0.3, "#5d6a75", { x: side * 0.67, y: 0.44 });
    kit.within({ x: side * 0.22, y: 0.29, rz: side * -0.42 }, () => {
      kit.box(0.24, 0.03, 0.22, "#e8e6df", { x: side * -0.11 });
      kit.box(0.24, 0.03, 0.012, blue, { x: side * -0.11, y: 0.03, z: 0.11 });
    });
  }
  for (const z of [-0.08, 0.08]) {
    kit.box(0.46, 0.035, 0.05, blue, { y: 0.82, z });
    kit.box(0.46, 0.035, 0.05, "#ffffff", { y: 0.9, z });
    for (let brace = -3; brace <= 3; brace += 1) {
      kit.box(0.012, 0.06, 0.04, blue, { x: brace * 0.066, y: 0.85, z });
    }
  }
  kit.within({ x: 0.04, y: 0.045, z: 0.46, ry: 1.4 }, () => {
    kit.box(0.1, 0.05, 0.34, "#ffffff");
    kit.box(0.08, 0.05, 0.2, "#e5403a", { y: 0.05 });
    kit.window(0.05, 0.03, { y: 0.06, z: 0.106 });
  });
  boat(kit, { x: -0.42, y: 0.045, z: 0.48, ry: 1.7 }, "#26384a");
  return kit;
};

export const stPancras = (): Kit => {
  const kit = new Kit();
  kit.box(1.36, 0.04, 1.2, "#c2c0ba");
  const brick = "#a84f38";
  const trim = "#e3cfa9";
  const slate = "#55616d";
  kit.box(1.12, 0.5, 0.36, brick, { y: 0.04, z: -0.08 });
  for (const y of [0.17, 0.33, 0.5]) kit.box(1.13, 0.022, 0.37, trim, { y, z: -0.08 });
  kit.windows(
    { width: 1.04, height: 0.46 },
    { columns: 11, rows: 3 },
    { width: 0.045, height: 0.085 },
    { y: 0.05, z: 0.108 },
  );
  kit.gable(0.38, 0.26, 1.12, slate, { y: 0.54, z: -0.08, ry: Math.PI / 2 });
  for (let dormer = -3; dormer <= 3; dormer += 1) {
    const x = dormer * 0.14;
    kit.box(0.07, 0.12, 0.08, brick, { x, y: 0.54, z: 0.07 });
    kit.gable(0.09, 0.09, 0.09, slate, { x, y: 0.66, z: 0.07 });
    kit.window(0.03, 0.06, { x, y: 0.57, z: 0.112 });
  }
  const tower = (x: number, width: number, height: number, spire: number) => {
    kit.within({ x, y: 0.04, z: 0.02 }, () => {
      kit.box(width, height, width, brick);
      kit.box(width + 0.02, 0.03, width + 0.02, trim, { y: height * 0.72 });
      kit.box(width + 0.03, 0.035, width + 0.03, trim, { y: height });
      kit.cylinder(
        width * 0.32,
        0.012,
        "#fbf6e8",
        { y: height * 0.86, z: width / 2, rx: Math.PI / 2 },
        { segments: 16 },
      );
      kit.pyramid(width * 0.98, spire, width * 0.98, slate, { y: height + 0.03 });
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          kit.cone(
            0.024,
            0.15,
            slate,
            { x: (sx * width) / 2, y: height + 0.03, z: (sz * width) / 2 },
            6,
          );
        }
      }
      kit.cone(0.008, 0.09, "#d9b44a", { y: height + spire }, 5);
      kit.window(width * 0.36, 0.13, { y: height * 0.45, z: width / 2 + 0.002 });
    });
  };
  tower(0.52, 0.21, 0.94, 0.42);
  tower(-0.54, 0.18, 0.72, 0.4);
  kit.arch(0.2, 0.3, 0.05, { width: 0.12, height: 0.24 }, trim, { x: -0.06, y: 0.04, z: 0.12 });
  kit.within({ y: 0.3, z: -0.42 }, () => {
    const shed = new Shape();
    shed.absellipse(0, 0, 0.5, 0.42, 0, Math.PI, false, 0);
    shed.closePath();
    kit.prism(shed, 0.36, "#8fb1bd");
  });
  kit.within({ x: 0.12, y: 0.04, z: 0.42 }, () => {
    kit.box(0.24, 0.17, 0.09, "#c9222b", { y: 0.03 });
    kit.windows(
      { width: 0.21, height: 0.15 },
      { columns: 5, rows: 2 },
      { width: 0.03, height: 0.04 },
      { y: 0.045, z: 0.046 },
    );
    for (const x of [-0.07, 0.07]) {
      kit.within({ x, y: 0.03, z: 0.04, rx: Math.PI / 2 }, () => {
        kit.cylinder(0.028, 0.014, "#26282b", {}, { segments: 10 });
      });
    }
  });
  kit.box(0.045, 0.14, 0.045, "#c9222b", { x: -0.32, y: 0.04, z: 0.42 });
  tree(kit, { x: -0.56, y: 0.04, z: 0.42 }, 0.8);
  return kit;
};

export const reine = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.05, 1.3, "#2f7f9c", { layer: "water" });
  kit.rock(0.52, "#76808a", { x: -0.3, y: 0.06, z: -0.5 }, 1.75);
  kit.rock(0.44, "#828c95", { x: 0.32, y: 0.04, z: -0.54 }, 1.95);
  kit.rock(0.34, "#6d7780", { x: 0.62, y: 0.02, z: -0.4 }, 1.4);
  kit.cone(0.2, 0.32, "#f5f8f9", { x: -0.3, y: 0.76, z: -0.5 }, 7);
  kit.cone(0.17, 0.32, "#f5f8f9", { x: 0.32, y: 0.7, z: -0.54 }, 7);
  kit.rock(0.42, "#7f9a5e", { x: -0.44, y: 0.01, z: -0.16 }, 0.32);
  kit.rock(0.44, "#86a063", { x: 0.36, y: 0.01, z: -0.14 }, 0.3);
  const cabin = (x: number, z: number, ry: number, wallColor = "#b8302b") => {
    kit.within({ x, z, ry }, () => {
      for (const sx of [-0.09, 0.09]) {
        for (const sz of [-0.12, 0, 0.12]) {
          kit.cylinder(0.012, 0.16, "#6a5140", { x: sx, y: 0, z: sz }, { segments: 5 });
        }
      }
      kit.box(0.3, 0.02, 0.38, "#9c7c5c", { y: 0.14, z: 0.03 });
      gabledHouse(
        kit,
        { width: 0.22, depth: 0.28, walls: 0.17, roof: 0.13, wallColor, roofColor: "#4a5560" },
        { y: 0.16 },
      );
      for (const side of [-1, 1]) {
        kit.box(0.012, 0.17, 0.012, "#ffffff", { x: side * 0.108, y: 0.16, z: 0.142 });
      }
      kit.box(0.05, 0.06, 0.05, "#8a8f94", { x: 0.05, y: 0.42, z: -0.05 });
      for (const side of [-1, 1]) {
        kit.box(0.066, 0.076, 0.008, "#ffffff", { x: side * 0.055, y: 0.215, z: 0.142 });
        kit.window(0.046, 0.056, { x: side * 0.055, y: 0.225, z: 0.146 });
      }
    });
  };
  cabin(-0.46, 0.16, 0.16);
  cabin(-0.1, 0.24, 0.05);
  cabin(0.27, 0.2, -0.1, "#d9a13b");
  cabin(0.56, 0.02, -0.35);
  kit.within({ x: 0.52, z: 0.44 }, () => {
    for (const side of [-1, 1]) {
      for (const x of [-0.13, 0.13]) {
        kit.within({ x, y: 0.02, z: side * 0.06, rx: side * -0.24 }, () => {
          kit.cylinder(0.007, 0.26, "#a98a68", {}, { segments: 5 });
        });
      }
    }
    for (const y of [0.15, 0.22]) {
      kit.box(0.32, 0.01, 0.01, "#a98a68", { y });
      for (let fish = -4; fish <= 4; fish += 1) {
        kit.box(0.012, 0.05, 0.01, "#e4d6b8", { x: fish * 0.033, y: y - 0.05 });
      }
    }
  });
  boat(kit, { x: -0.28, y: 0.045, z: 0.52, ry: 1.2 }, "#ffffff");
  boat(kit, { x: 0.1, y: 0.045, z: 0.55, ry: 1.8 }, "#2f5f9f");
  return kit;
};

export const bryggen = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.04, 0.42, "#2f7f9c", { z: 0.44, layer: "water" });
  kit.box(1.4, 0.1, 0.2, "#a3937d", { z: 0.18 });
  kit.box(1.4, 0.08, 0.8, "#a9a08d", { z: -0.26 });
  const row = ["#b5352c", "#e0a339", "#f1ebdc", "#a83229", "#d98a35", "#c4b18a"];
  for (const [index, wallColor] of row.entries()) {
    const x = -0.56 + index * 0.224;
    const walls = 0.5 + (index % 2) * 0.04;
    kit.within({ x, y: 0.08, z: -0.16 }, () => {
      gabledHouse(
        kit,
        { width: 0.216, depth: 0.52, walls, roof: 0.26, wallColor, roofColor: "#6d4a3b" },
        {},
      );
      for (const line of [-0.075, -0.025, 0.025, 0.075]) {
        kit.box(0.004, walls + 0.05, 0.004, "#4a2a22", { x: line, z: 0.262 });
      }
      kit.windows(
        { width: 0.2, height: walls - 0.12 },
        { columns: 3, rows: 3 },
        { width: 0.034, height: 0.06 },
        { y: 0.14, z: 0.263 },
      );
      for (const y of [0.13, 0.29]) kit.box(0.2, 0.01, 0.01, "#f6f2e8", { y, z: 0.264 });
      kit.window(0.04, 0.05, { y: walls + 0.05, z: 0.263 });
      kit.box(0.06, 0.1, 0.008, "#3d5a48", { x: 0.02, z: 0.264 });
      kit.box(0.02, 0.02, 0.07, "#4a3626", { y: walls + 0.18, z: 0.28 });
    });
  }
  kit.within({ x: 0.2, y: 0.03, z: 0.46, ry: Math.PI / 2 }, () => {
    boat(kit, {}, "#6a4632", 0.7);
    kit.cylinder(0.01, 0.62, "#8a6a4d", { y: 0.03 }, { segments: 6 });
    kit.box(0.24, 0.26, 0.012, "#f2ead6", { y: 0.24, ry: 0.2 });
    kit.box(0.27, 0.014, 0.014, "#8a6a4d", { y: 0.5, ry: 0.2 });
    kit.box(0.05, 0.08, 0.262, "#b5352c", { y: 0.24, ry: Math.PI / 2 + 0.2, x: 0 });
  });
  boat(kit, { x: -0.44, y: 0.03, z: 0.46, ry: 1.6 }, "#ffffff");
  for (const x of [-0.5, -0.42, -0.46]) {
    kit.cylinder(
      0.03,
      0.06,
      "#8a5a34",
      { x, y: x === -0.46 ? 0.16 : 0.1, z: 0.2 },
      { segments: 9 },
    );
  }
  flag(kit, { x: 0.62, y: 0.1, z: 0.2 }, ["#ba0c2f", "#ffffff", "#00205b", "#ffffff", "#ba0c2f"]);
  return kit;
};
