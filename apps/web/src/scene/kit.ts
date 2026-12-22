import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Material,
  Path,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { materials } from "./materials.ts";
import { drawFascia } from "./signs.ts";

export type Layer = "solid" | "glow" | "water";

export interface Place {
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly ry?: number;
  readonly rx?: number;
  readonly rz?: number;
  readonly layer?: Layer;
}

const LAYER_MATERIALS: Readonly<Record<Layer, Material>> = {
  solid: materials.solid,
  glow: materials.glow,
  water: materials.water,
};

export class Kit {
  readonly #parts: Record<Layer, Array<BufferGeometry>> = { solid: [], glow: [], water: [] };
  readonly #signs: Array<Mesh> = [];
  #origin = new Matrix4();

  within(place: Place, draw: () => void): this {
    const outer = this.#origin;
    this.#origin = outer.clone().multiply(placement(place));
    draw();
    this.#origin = outer;
    return this;
  }

  add(source: BufferGeometry, color: string, place: Place = {}): this {
    const geometry = source.index ? source.toNonIndexed() : source;
    geometry.deleteAttribute("uv");
    geometry.applyMatrix4(placement(place)).applyMatrix4(this.#origin);
    const tint = new Color(color);
    const count = geometry.getAttribute("position").count;
    const colors = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) tint.toArray(colors, index * 3);
    geometry.setAttribute("color", new BufferAttribute(colors, 3));
    this.#parts[place.layer ?? "solid"].push(geometry);
    return this;
  }

  box(width: number, height: number, depth: number, color: string, place?: Place): this {
    return this.add(
      new BoxGeometry(width, height, depth).translate(0, height / 2, 0),
      color,
      place,
    );
  }

  cylinder(
    radius: number,
    height: number,
    color: string,
    place?: Place,
    options: { readonly top?: number; readonly segments?: number } = {},
  ): this {
    const { top = radius, segments = 14 } = options;
    return this.add(
      new CylinderGeometry(top, radius, height, segments).translate(0, height / 2, 0),
      color,
      place,
    );
  }

  cone(radius: number, height: number, color: string, place?: Place, segments = 14): this {
    return this.add(
      new ConeGeometry(radius, height, segments).translate(0, height / 2, 0),
      color,
      place,
    );
  }

  pyramid(width: number, height: number, depth: number, color: string, place?: Place): this {
    const geometry = new ConeGeometry(Math.SQRT1_2, 1, 4)
      .rotateY(Math.PI / 4)
      .translate(0, 0.5, 0)
      .scale(width, height, depth);
    return this.add(geometry, color, place);
  }

  gable(width: number, height: number, depth: number, color: string, place?: Place): this {
    const outline = new Shape();
    outline.moveTo(-width / 2, 0);
    outline.lineTo(width / 2, 0);
    outline.lineTo(0, height);
    outline.closePath();
    return this.prism(outline, depth, color, place);
  }

  prism(outline: Shape, depth: number, color: string, place?: Place, curveSegments = 10): this {
    const geometry = new ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments });
    return this.add(geometry.translate(0, 0, -depth / 2), color, place);
  }

  arch(
    width: number,
    height: number,
    depth: number,
    opening: { readonly width: number; readonly height: number },
    color: string,
    place?: Place,
  ): this {
    const outline = rectangle(width, height);
    outline.holes.push(archway(opening.width, opening.height, 0));
    return this.prism(outline, depth, color, place);
  }

  arcade(
    width: number,
    height: number,
    depth: number,
    openings: {
      readonly count: number;
      readonly width: number;
      readonly height: number;
      readonly sill?: number;
    },
    color: string,
    place?: Place,
  ): this {
    const outline = rectangle(width, height);
    const pitch = width / openings.count;
    for (let index = 0; index < openings.count; index += 1) {
      const x = (index - (openings.count - 1) / 2) * pitch;
      outline.holes.push(archway(openings.width, openings.height, x, openings.sill ?? 0.001));
    }
    return this.prism(outline, depth, color, place, 5);
  }

  dome(radius: number, color: string, place?: Place, stretch = 1): this {
    const geometry = new SphereGeometry(radius, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    return this.add(geometry.scale(1, stretch, 1), color, place);
  }

  ball(radius: number, color: string, place?: Place): this {
    return this.add(new SphereGeometry(radius, 12, 9), color, place);
  }

  rock(radius: number, color: string, place?: Place, squash = 0.8): this {
    const geometry = new IcosahedronGeometry(radius, 1).scale(1, squash, 1);
    geometry.computeVertexNormals();
    return this.add(geometry, color, place);
  }

  ring(radius: number, tube: number, color: string, place?: Place): this {
    return this.add(new TorusGeometry(radius, tube, 6, 28), color, place);
  }

  window(width: number, height: number, place: Place): this {
    return this.box(width, height, 0.012, "#ffe2a0", { ...place, layer: "glow" });
  }

  windows(
    area: { readonly width: number; readonly height: number },
    grid: { readonly columns: number; readonly rows: number },
    pane: { readonly width: number; readonly height: number },
    place: Place,
  ): this {
    return this.within(place, () => {
      for (let row = 0; row < grid.rows; row += 1) {
        for (let column = 0; column < grid.columns; column += 1) {
          this.window(pane.width, pane.height, {
            x: ((column + 0.5) / grid.columns - 0.5) * area.width,
            y: ((row + 0.5) / grid.rows) * area.height - pane.height / 2,
          });
        }
      }
    });
  }

  sign(
    text: string,
    size: { readonly width: number; readonly height: number },
    colors: { readonly ink: string; readonly background: string },
    place: Place,
  ): this {
    const map = drawFascia(text, colors.ink, colors.background);
    const board = new Mesh(
      new PlaneGeometry(size.width, size.height),
      new MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: "#ffffff",
        emissiveIntensity: 0.25,
      }),
    );
    board.geometry.applyMatrix4(placement(place)).applyMatrix4(this.#origin);
    this.#signs.push(board);
    return this;
  }

  build(): Group {
    const group = new Group();
    for (const sign of this.#signs) group.add(sign);
    for (const layer of ["solid", "glow", "water"] as const) {
      const parts = this.#parts[layer];
      if (parts.length === 0) continue;
      const mesh = new Mesh(mergeGeometries(parts), LAYER_MATERIALS[layer]);
      mesh.castShadow = layer === "solid";
      mesh.receiveShadow = layer !== "glow";
      group.add(mesh);
      for (const part of parts) part.dispose();
    }
    return group;
  }
}

const placement = ({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0 }: Place): Matrix4 =>
  new Matrix4()
    .makeTranslation(x, y, z)
    .multiply(new Matrix4().makeRotationY(ry))
    .multiply(new Matrix4().makeRotationX(rx))
    .multiply(new Matrix4().makeRotationZ(rz));

const rectangle = (width: number, height: number): Shape => {
  const outline = new Shape();
  outline.moveTo(-width / 2, 0);
  outline.lineTo(width / 2, 0);
  outline.lineTo(width / 2, height);
  outline.lineTo(-width / 2, height);
  outline.closePath();
  return outline;
};

const archway = (width: number, height: number, x: number, sill = 0.001): Path => {
  const spring = sill + height - width / 2;
  const opening = new Path();
  opening.moveTo(x - width / 2, sill);
  opening.lineTo(x - width / 2, spring);
  opening.absarc(x, spring, width / 2, Math.PI, 0, true);
  opening.lineTo(x + width / 2, sill);
  opening.closePath();
  return opening;
};
