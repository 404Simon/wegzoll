import {
  AdditiveBlending,
  BufferAttribute,
  type BufferGeometry,
  Color,
  MeshBasicMaterial,
  MeshStandardMaterial,
} from "three";

export const materials = {
  solid: new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }),
  glow: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.35,
    emissive: "#ffc163",
    emissiveIntensity: 0,
  }),
  water: new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
  }),
  paint: new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.08 }),
  beam: new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  }),
} as const;

const LAMPLIGHT = new Color("#ffd58a");

export const fadeOut = (
  geometry: BufferGeometry,
  brightness: (x: number, z: number) => number,
): BufferGeometry => {
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 3);
  for (let index = 0; index < position.count; index += 1) {
    const strength = Math.max(0, brightness(position.getX(index), position.getZ(index))) ** 2;
    LAMPLIGHT.clone()
      .multiplyScalar(strength)
      .toArray(colors, index * 3);
  }
  return geometry.setAttribute("color", new BufferAttribute(colors, 3));
};
