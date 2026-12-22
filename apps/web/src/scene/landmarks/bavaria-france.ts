import { CylinderGeometry, Shape } from "three";
import { Kit } from "../kit.ts";
import { boat, flag, gabledHouse, pine, tree } from "./details.ts";

const BEAM = "#7a4530";

export const cigkoeftem = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.03, 1.3, "#bfbdb6");
  kit.box(1.06, 0.42, 0.62, "#f4f1e8", { y: 0.03, z: -0.24 });
  kit.box(1.06, 0.46, 0.6, "#efd9b4", { y: 0.45, z: -0.24 });
  kit.box(1.1, 0.03, 0.66, "#c9b48e", { y: 0.9, z: -0.24 });
  kit.within({ y: 0.93, z: -0.24 }, () => {
    kit.pyramid(1.12, 0.3, 0.68, "#7d3b2f");
    for (const x of [-0.24, 0.24]) {
      gabledHouse(
        kit,
        {
          width: 0.15,
          depth: 0.16,
          walls: 0.1,
          roof: 0.07,
          wallColor: "#efd9b4",
          roofColor: "#7d3b2f",
        },
        { x, y: 0.02, z: 0.2 },
      );
      kit.window(0.06, 0.08, { x, y: 0.04, z: 0.284 });
    }
  });
  kit.windows(
    { width: 1, height: 0.42 },
    { columns: 5, rows: 1 },
    { width: 0.1, height: 0.2 },
    { y: 0.5, z: 0.062 },
  );
  kit.box(0.94, 0.28, 0.014, "#ffe2a0", { y: 0.06, z: 0.072, layer: "glow" });
  for (const x of [-0.47, -0.16, 0.16, 0.47]) {
    kit.box(0.025, 0.29, 0.024, "#2c5b33", { x, y: 0.05, z: 0.08 });
  }
  kit.box(1.04, 0.12, 0.05, "#2f8f3f", { y: 0.35, z: 0.1 });
  kit.sign(
    "ÇİĞKÖFTEM · VEGAN",
    { width: 0.98, height: 0.105 },
    { ink: "#ffffff", background: "#2f8f3f" },
    { y: 0.413, z: 0.127 },
  );
  kit.box(1.04, 0.018, 0.054, "#d8362f", { y: 0.34, z: 0.1 });
  kit.within({ x: 0.36, y: 0.03, z: 0.36 }, () => {
    kit.cylinder(0.13, 0.03, "#ffffff", { y: 0.17 }, { segments: 16 });
    kit.cylinder(0.02, 0.17, "#7c8288", {}, { segments: 6 });
    for (let leaf = 0; leaf < 7; leaf += 1) {
      const angle = (leaf / 7) * Math.PI * 2;
      kit.rock(
        0.045,
        leaf % 2 ? "#6db644" : "#57a038",
        {
          x: Math.cos(angle) * 0.09,
          y: 0.215,
          z: Math.sin(angle) * 0.09,
        },
        0.5,
      );
    }
    for (const [x, y, z] of [
      [-0.04, 0.24, 0.03],
      [0.05, 0.24, 0.02],
      [0, 0.24, -0.05],
      [0.005, 0.29, 0.005],
    ] as const) {
      kit.rock(0.045, "#a8442a", { x, y, z }, 0.8);
    }
    kit.box(0.03, 0.02, 0.08, "#f3dc4a", { x: 0.1, y: 0.23, z: -0.03, ry: 0.6 });
  });
  kit.within({ x: -0.36, y: 0.03, z: 0.38, ry: 0.3 }, () => {
    kit.box(0.2, 0.02, 0.05, "#3c4147", { y: 0.02 });
    kit.within({ y: 0.08, rz: 0.15 }, () => {
      kit.cylinder(0.065, 0.34, "#ecd3a2", {}, { top: 0.085, segments: 14 });
      kit.cylinder(0.07, 0.17, "#2f8f3f", { y: -0.005 }, { top: 0.082, segments: 14 });
      kit.rock(0.07, "#6db644", { y: 0.35 }, 0.7);
      kit.rock(0.05, "#a8442a", { x: 0.02, y: 0.39 }, 0.8);
      kit.ball(0.026, "#e5403a", { x: -0.04, y: 0.39, z: 0.03 });
    });
  });
  tree(kit, { x: -0.62, y: 0.03, z: 0.18 }, 0.9);
  return kit;
};

export const bamberg = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.04, 1.3, "#4f97a6", { layer: "water" });
  for (let ripple = 0; ripple < 7; ripple += 1) {
    kit.box(0.2, 0.012, 0.018, "#e4f1f2", {
      x: -0.55 + ripple * 0.18,
      y: 0.036,
      z: 0.36 + (ripple % 3) * 0.09,
      ry: 0.15,
    });
  }
  kit.box(0.7, 0.13, 0.5, "#98907f", { z: -0.06, y: 0.01 });
  kit.within({ x: 0.36, z: -0.06, ry: -Math.PI / 2 }, () => {
    kit.pyramid(0.5, 0.2, 0.13, "#98907f", { y: 0.07, z: -0.01, rx: -Math.PI / 2 });
  });
  for (const side of [-1, 1]) {
    kit.arcade(0.5, 0.2, 0.26, { count: 2, width: 0.17, height: 0.14 }, "#b3a68f", {
      x: side * 0.5,
      y: 0.04,
      z: -0.1,
    });
    kit.box(0.5, 0.05, 0.03, "#c4b89f", { x: side * 0.5, y: 0.24, z: 0.02 });
    kit.box(0.5, 0.05, 0.03, "#c4b89f", { x: side * 0.5, y: 0.24, z: -0.22 });
  }
  kit.within({ x: 0.1, y: 0.14, z: -0.1 }, () => {
    kit.box(0.54, 0.4, 0.36, "#e8b59a");
    kit.box(0.56, 0.02, 0.38, "#f3e2cc", { y: 0.4 });
    kit.windows(
      { width: 0.5, height: 0.38 },
      { columns: 5, rows: 2 },
      { width: 0.045, height: 0.095 },
      { y: 0.03, z: 0.184 },
    );
    for (const x of [-0.2, 0, 0.2]) {
      kit.box(0.014, 0.4, 0.008, "#c46a52", { x: x + 0.05, z: 0.182 });
    }
    kit.within({ y: 0.42 }, () => {
      kit.add(mansard(0.56, 0.38, 0.17), "#8f4634");
      kit.gable(0.24, 0.12, 0.42, "#8f4634", { y: 0.17, ry: Math.PI / 2 });
    });
  });
  kit.within({ x: -0.24, y: 0.14, z: -0.1 }, () => {
    kit.arch(0.22, 0.92, 0.34, { width: 0.13, height: 0.3 }, "#efc9a8");
    kit.window(0.07, 0.13, { y: 0.5, z: 0.174 });
    kit.cylinder(0.04, 0.012, "#f6efe0", { y: 0.76, z: 0.17, rx: Math.PI / 2 }, { segments: 14 });
    kit.box(0.25, 0.03, 0.37, "#c46a52", { y: 0.92 });
    kit.dome(0.14, "#5e7f78", { y: 0.95 }, 0.9);
    kit.cylinder(0.055, 0.09, "#efc9a8", { y: 1.06 }, { segments: 8 });
    kit.dome(0.062, "#5e7f78", { y: 1.15 }, 1.3);
    kit.cone(0.012, 0.13, "#d9b44a", { y: 1.22 }, 6);
  });
  kit.within({ x: 0.45, y: 0.17, z: 0.1 }, () => {
    kit.box(0.2, 0.26, 0.24, "#f0e2bf");
    for (const x of [-0.09, -0.03, 0.03, 0.09]) kit.box(0.014, 0.26, 0.01, BEAM, { x, z: 0.121 });
    for (const y of [0, 0.12, 0.245]) kit.box(0.2, 0.014, 0.01, BEAM, { y, z: 0.121 });
    kit.window(0.04, 0.06, { x: 0, y: 0.15, z: 0.122 });
    for (const side of [-1, 1]) {
      kit.within({ x: side * 0.08, y: -0.11, z: 0.09, rz: side * 0.5 }, () => {
        kit.box(0.016, 0.13, 0.016, BEAM);
      });
    }
    gabledHouse(
      kit,
      {
        width: 0.24,
        depth: 0.2,
        walls: 0.01,
        roof: 0.13,
        wallColor: "#f0e2bf",
        roofColor: "#8f4634",
      },
      { y: 0.26 },
    );
  });
  boat(kit, { x: -0.42, y: 0.03, z: 0.5, ry: 1.3 }, "#8a5a34");
  return kit;
};

export const kaiserburg = (): Kit => {
  const kit = new Kit();
  kit.rock(0.76, "#a88a6b", { y: 0.02, z: -0.08 }, 0.42);
  kit.rock(0.42, "#b2937a", { x: 0.42, y: 0.06, z: 0.12 }, 0.6);
  kit.rock(0.4, "#a88a6b", { x: -0.46, y: 0.06, z: 0.14 }, 0.55);
  const sandstone = "#c9a27e";
  const roof = "#a5482f";
  kit.within({ y: 0.28 }, () => {
    kit.box(1.16, 0.14, 0.05, "#b8906d", { z: 0.24 });
    for (let merlon = -7; merlon <= 7; merlon += 1) {
      kit.box(0.04, 0.045, 0.05, "#b8906d", { x: merlon * 0.076, y: 0.14, z: 0.24 });
    }
    gabledHouse(
      kit,
      { width: 0.3, depth: 0.62, walls: 0.34, roof: 0.24, wallColor: "#d8b48f", roofColor: roof },
      { x: 0.32, z: -0.08, ry: Math.PI / 2 },
    );
    kit.windows(
      { width: 0.58, height: 0.3 },
      { columns: 6, rows: 2 },
      { width: 0.04, height: 0.07 },
      { x: 0.32, y: 0.03, z: 0.074 },
    );
    gabledHouse(
      kit,
      { width: 0.26, depth: 0.26, walls: 0.26, roof: 0.2, wallColor: "#ead8b8", roofColor: roof },
      { x: -0.06, z: 0.06 },
    );
    for (const x of [-0.16, -0.06, 0.04]) kit.box(0.014, 0.26, 0.01, BEAM, { x, z: 0.192 });
    kit.box(0.26, 0.014, 0.01, BEAM, { x: -0.06, y: 0.13, z: 0.192 });
    kit.window(0.05, 0.07, { x: -0.06, y: 0.16, z: 0.193 });
    kit.within({ x: -0.4, z: -0.02 }, () => {
      kit.cylinder(0.15, 0.78, sandstone, {}, { top: 0.135, segments: 18 });
      kit.cylinder(0.175, 0.13, "#e9d9bd", { y: 0.78 }, { segments: 18 });
      for (let beam = 0; beam < 18; beam += 1) {
        const angle = (beam / 18) * Math.PI * 2;
        kit.box(0.014, 0.13, 0.012, BEAM, {
          x: Math.sin(angle) * 0.173,
          y: 0.78,
          z: Math.cos(angle) * 0.173,
          ry: angle,
        });
      }
      kit.cone(0.2, 0.2, roof, { y: 0.91 }, 18);
      kit.cylinder(0.045, 0.06, "#e9d9bd", { y: 1.06 }, { segments: 8 });
      kit.cone(0.06, 0.13, roof, { y: 1.12 }, 8);
      kit.window(0.03, 0.07, { y: 0.32, z: 0.145 });
      kit.window(0.03, 0.07, { y: 0.56, z: 0.141 });
    });
    kit.within({ x: 0.1, z: -0.3 }, () => {
      kit.box(0.17, 0.78, 0.17, sandstone);
      kit.box(0.19, 0.03, 0.19, "#b8906d", { y: 0.6 });
      kit.pyramid(0.2, 0.34, 0.2, roof, { y: 0.78 });
      flag(kit, { y: 1.1 }, ["#d8232a", "#ffffff"]);
    });
  });
  tree(kit, { x: 0.6, y: 0.02, z: 0.5 }, 1.1);
  tree(kit, { x: -0.62, y: 0.02, z: 0.5 }, 1);
  tree(kit, { x: 0.1, y: 0.02, z: 0.56 }, 0.8, "#79ad52");
  return kit;
};

export const stuttgartStation = (): Kit => {
  const kit = new Kit();
  kit.box(1.36, 0.04, 1.2, "#c4c4be");
  const limestone = "#c2b294";
  kit.box(0.8, 0.36, 0.42, limestone, { x: 0.18, y: 0.04, z: -0.16 });
  kit.arcade(0.78, 0.3, 0.04, { count: 7, width: 0.066, height: 0.27 }, "#d0c1a4", {
    x: 0.18,
    y: 0.04,
    z: 0.07,
  });
  kit.box(0.78, 0.28, 0.01, "#ffe2a0", { x: 0.18, y: 0.04, z: 0.055, layer: "glow" });
  kit.box(0.84, 0.04, 0.46, "#a8987a", { x: 0.18, y: 0.4, z: -0.15 });
  kit.within({ x: -0.42, z: -0.06, y: 0.04 }, () => {
    kit.box(0.3, 1.02, 0.3, "#cbbb9c");
    kit.windows(
      { width: 0.24, height: 0.9 },
      { columns: 3, rows: 7 },
      { width: 0.03, height: 0.07 },
      { y: 0.06, z: 0.152 },
    );
    kit.cylinder(0.075, 0.012, "#f4f4ef", { y: 0.93, z: 0.15, rx: Math.PI / 2 }, { segments: 18 });
    kit.box(0.008, 0.055, 0.006, "#1c2126", { y: 0.93, z: 0.168 });
    kit.box(0.045, 0.008, 0.006, "#1c2126", { x: 0.018, y: 0.925, z: 0.168 });
    kit.box(0.32, 0.03, 0.32, "#a8987a", { y: 1.02 });
    flag(kit, { y: 1.05 }, ["#1c1c1c", "#f5c211"]);
  });
  kit.box(1.3, 0.02, 0.4, "#b98f5a", { y: 0.04, z: 0.38 });
  for (const x of [-0.34, 0.02, 0.38]) {
    kit.within({ x, y: 0.05, z: 0.38 }, () => {
      kit.dome(0.13, "#f3f5f4", {}, 0.75);
      kit.ball(0.075, "#ffe2a0", { y: 0.06, z: 0.055, layer: "glow" });
    });
  }
  kit.within({ x: 0.6, y: 0.06, z: 0.36 }, () => {
    kit.box(0.05, 0.98, 0.05, "#f0b41c");
    kit.box(0.72, 0.035, 0.04, "#f0b41c", { x: -0.16, y: 0.94 });
    kit.box(0.08, 0.07, 0.07, "#5b6268", { x: 0.16, y: 0.88 });
    kit.cylinder(0.004, 0.34, "#33383d", { x: -0.42, y: 0.6 }, { segments: 4 });
    kit.box(0.07, 0.05, 0.07, "#c6453a", { x: -0.42, y: 0.55 });
  });
  for (const x of [-0.6, -0.5]) {
    kit.cone(0.03, 0.08, "#f07f1e", { x, y: 0.06, z: 0.5 }, 8);
  }
  return kit;
};

export const colmar = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.04, 0.44, "#4e938b", { z: 0.36, layer: "water" });
  kit.box(1.4, 0.1, 0.09, "#a79a86", { z: 0.12 });
  kit.box(1.4, 0.1, 0.06, "#a79a86", { z: 0.62 });
  const walls = ["#4f8f9e", "#e59b4f", "#c95e4e", "#e9d38a", "#7fae7a", "#d88fa0"];
  for (const [index, wallColor] of walls.entries()) {
    const x = -0.575 + index * 0.23;
    const height = 0.42 + ((index * 5) % 3) * 0.08;
    kit.within({ x, y: 0.04, z: -0.12 }, () => {
      gabledHouse(
        kit,
        { width: 0.225, depth: 0.42, walls: height, roof: 0.24, wallColor, roofColor: "#8b4a37" },
        {},
      );
      kit.box(0.235, height * 0.5, 0.03, wallColor, { y: height * 0.5, z: 0.215 });
      for (const beam of [-0.1, 0, 0.1]) {
        kit.box(0.014, height * 0.5, 0.01, "#6a4028", { x: beam, y: height * 0.5, z: 0.232 });
      }
      for (const y of [height * 0.5, height * 0.74, height - 0.01]) {
        kit.box(0.235, 0.014, 0.01, "#6a4028", { y, z: 0.232 });
      }
      for (const side of [-1, 1]) {
        kit.within({ x: side * 0.045, y: height, z: 0.214, rz: side * 0.6 }, () => {
          kit.box(0.012, 0.14, 0.008, "#6a4028");
        });
      }
      kit.windows(
        { width: 0.2, height: height * 0.9 },
        { columns: 2, rows: 2 },
        { width: 0.045, height: 0.075 },
        { y: 0.02, z: 0.239 },
      );
      kit.window(0.03, 0.045, { y: height + 0.07, z: 0.216 });
      kit.box(0.19, 0.02, 0.025, "#7a5a3c", { y: height * 0.52, z: 0.25 });
      for (const flower of [-0.07, -0.02, 0.03, 0.08]) {
        kit.rock(0.02, index % 2 ? "#e85d75" : "#d8362f", {
          x: flower,
          y: height * 0.52 + 0.03,
          z: 0.255,
        });
      }
    });
  }
  boat(kit, { x: 0.14, y: 0.03, z: 0.34, ry: 1.5 }, "#3f6f4a", 0.42);
  for (let pot = 0; pot < 9; pot += 1) {
    kit.rock(0.032, ["#e85d75", "#f5b83d", "#ffffff"][pot % 3] ?? "#ffffff", {
      x: -0.62 + pot * 0.155,
      y: 0.12,
      z: 0.62,
    });
  }
  return kit;
};

export const etretat = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.05, 1.3, "#3f93b5", { layer: "water" });
  kit.box(1.4, 0.04, 0.2, "#e3d6b8", { z: 0.56, y: 0.015 });
  const chalk = ["#f1ede2", "#e2dccd", "#f1ede2", "#d9d2c0"];
  const cliff = new Shape();
  cliff.moveTo(-0.7, 0);
  cliff.lineTo(0.06, 0);
  cliff.quadraticCurveTo(0.1, 0.46, 0.24, 0.5);
  cliff.quadraticCurveTo(0.37, 0.46, 0.36, 0);
  cliff.lineTo(0.52, 0);
  cliff.quadraticCurveTo(0.55, 0.42, 0.42, 0.62);
  cliff.quadraticCurveTo(0.3, 0.72, 0.08, 0.8);
  cliff.lineTo(-0.7, 0.92);
  cliff.closePath();
  kit.prism(cliff, 0.34, chalk[0] ?? "#f1ede2", { y: 0.02, z: -0.2 }, 8);
  for (let layer = 0; layer < 6; layer += 1) {
    kit.box(0.74, 0.014, 0.35, chalk[(layer % 3) + 1] ?? "#d9d2c0", {
      x: -0.333,
      y: 0.12 + layer * 0.11,
      z: -0.2,
    });
  }
  const turf = new Shape();
  turf.moveTo(-0.7, 0.92);
  turf.lineTo(0.08, 0.8);
  turf.quadraticCurveTo(0.3, 0.72, 0.42, 0.62);
  turf.lineTo(0.4, 0.68);
  turf.quadraticCurveTo(0.3, 0.77, 0.08, 0.85);
  turf.lineTo(-0.7, 0.98);
  turf.closePath();
  kit.prism(turf, 0.38, "#79a953", { y: 0.02, z: -0.2 }, 8);
  kit.within({ x: 0.56, z: 0.12 }, () => {
    kit.cone(0.13, 0.74, "#f1ede2", { y: 0.02 }, 7);
    for (const [y, radius] of [
      [0.14, 0.112],
      [0.3, 0.084],
      [0.46, 0.055],
    ] as const) {
      kit.cylinder(radius, 0.014, "#d9d2c0", { y }, { segments: 7 });
    }
  });
  gabledHouse(
    kit,
    {
      width: 0.11,
      depth: 0.16,
      walls: 0.08,
      roof: 0.07,
      wallColor: "#c8bfae",
      roofColor: "#55606b",
    },
    { x: -0.46, y: 0.94, z: -0.2, ry: 0.4 },
  );
  for (const [x, z] of [
    [-0.4, 0.3],
    [0.1, 0.36],
    [0.3, 0.02],
  ] as const) {
    kit.box(0.2, 0.012, 0.025, "#e4f1f2", { x, y: 0.045, z, ry: 0.12 });
  }
  kit.within({ x: -0.12, y: 0.04, z: 0.26, ry: 1.2 }, () => {
    boat(kit, {}, "#ffffff", 0.24);
    kit.cylinder(0.006, 0.26, "#7a5a3c", { y: 0.03 }, { segments: 5 });
    kit.within({ y: 0.06, z: -0.045, ry: Math.PI / 2 }, () => {
      kit.gable(0.08, 0.2, 0.006, "#e5403a");
    });
  });
  return kit;
};

export const eiffel = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.03, 1.3, "#8fb765");
  kit.box(0.3, 0.012, 1.3, "#d9cba8", { y: 0.025 });
  kit.box(1.4, 0.012, 0.3, "#d9cba8", { y: 0.025 });
  const iron = "#8a6a4d";
  const legs = (from: number, to: number, base: number, height: number, thickness: number) => {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lean = Math.atan2(from - to, height);
        kit.within({ x: sx * from, y: base, z: sz * from, rx: sz * -lean }, () => {
          kit.box(thickness, height * 1.03, thickness, iron, { rz: sx * lean });
        });
      }
    }
  };
  legs(0.4, 0.23, 0.03, 0.42, 0.095);
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    kit.within({ ry }, () => {
      const arc = new CylinderGeometry(0.29, 0.29, 0.03, 18, 1, true, -Math.PI / 2, Math.PI);
      kit.add(arc.rotateX(-Math.PI / 2), "#a07c5a", { y: 0.17, z: 0.33 });
      kit.box(0.4, 0.03, 0.02, iron, { y: 0.24, z: 0.32 });
    });
  }
  kit.box(0.6, 0.05, 0.6, "#a07c5a", { y: 0.45 });
  kit.box(0.54, 0.035, 0.54, "#ffe2a0", { y: 0.5, layer: "glow" });
  legs(0.21, 0.11, 0.53, 0.4, 0.07);
  kit.box(0.34, 0.045, 0.34, "#a07c5a", { y: 0.93 });
  kit.box(0.3, 0.03, 0.3, "#ffe2a0", { y: 0.975, layer: "glow" });
  legs(0.085, 0.028, 1, 0.78, 0.045);
  for (let brace = 0; brace < 6; brace += 1) {
    const width = 0.2 - brace * 0.024;
    kit.box(width, 0.014, width, "#a07c5a", { y: 1.08 + brace * 0.12 });
  }
  kit.box(0.11, 0.04, 0.11, "#a07c5a", { y: 1.77 });
  kit.box(0.07, 0.05, 0.07, "#ffe2a0", { y: 1.81, layer: "glow" });
  kit.cone(0.03, 0.05, iron, { y: 1.86 }, 6);
  kit.cylinder(0.006, 0.18, iron, { y: 1.9 }, { segments: 5 });
  for (const x of [-0.56, 0.56]) {
    for (const z of [-0.5, -0.24, 0.28, 0.52]) tree(kit, { x, y: 0.03, z }, 0.75);
  }
  return kit;
};

export const walchensee = (): Kit => {
  const kit = new Kit();
  kit.box(1.4, 0.04, 1.3, "#8cb05f");
  kit.box(1.4, 0.03, 0.36, "#3a8fb0", { z: 0.47, y: 0.025, layer: "water" });
  kit.rock(0.62, "#7d8a72", { x: -0.16, y: 0.16, z: -0.5 }, 1.35);
  kit.rock(0.46, "#8a9480", { x: 0.44, y: 0.1, z: -0.5 }, 1.3);
  kit.rock(0.2, "#f4f6f5", { x: -0.17, y: 0.86, z: -0.5 }, 0.8);
  kit.within({ x: -0.05, y: 0.12, z: 0.1, rx: -0.62 }, () => {
    for (let pipe = 0; pipe < 6; pipe += 1) {
      kit.cylinder(0.026, 0.86, "#d5dadd", { x: -0.2 + pipe * 0.08 }, { segments: 8 });
    }
    for (const y of [0.2, 0.42, 0.64]) kit.box(0.52, 0.03, 0.06, "#a8a295", { y, z: -0.02 });
  });
  kit.box(0.98, 0.3, 0.26, "#e5dcc5", { x: 0.02, y: 0.04, z: 0.16 });
  kit.gable(0.3, 0.12, 1.02, "#9a4d38", { x: 0.02, y: 0.34, z: 0.16, ry: Math.PI / 2 });
  kit.arcade(0.96, 0.24, 0.02, { count: 8, width: 0.075, height: 0.2 }, "#f0e9d6", {
    x: 0.02,
    y: 0.06,
    z: 0.296,
  });
  kit.box(0.94, 0.2, 0.01, "#ffe2a0", { x: 0.02, y: 0.07, z: 0.288, layer: "glow" });
  kit.box(0.2, 0.44, 0.24, "#e5dcc5", { x: 0.58, y: 0.04, z: 0.14 });
  kit.pyramid(0.24, 0.12, 0.28, "#9a4d38", { x: 0.58, y: 0.48, z: 0.14 });
  for (const [x, z, size] of [
    [-0.6, -0.14, 1.1],
    [-0.5, 0.05, 0.9],
    [0.36, -0.16, 1],
    [0.6, -0.2, 1.15],
    [-0.62, -0.42, 1.2],
  ] as const) {
    pine(kit, { x, y: 0.04, z }, size);
  }
  return kit;
};

const mansard = (width: number, depth: number, height: number) =>
  new CylinderGeometry(Math.SQRT1_2 * 0.72, Math.SQRT1_2, 1, 4)
    .rotateY(Math.PI / 4)
    .translate(0, 0.5, 0)
    .scale(width, height, depth);
