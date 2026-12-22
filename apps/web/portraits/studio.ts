import { Vehicle } from "@wegzoll/contracts";
import { PROPERTY_TILES } from "@wegzoll/game";
import {
  Box3,
  DirectionalLight,
  type Group,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import "@fontsource-variable/overpass";
import { landmarkAt } from "~/scene/landmarks/index.ts";
import { buildMovingParts } from "~/scene/moving-parts.ts";
import { SIGN_FONT } from "~/scene/signs.ts";
import { buildVehicle } from "~/scene/vehicles.ts";

export interface Portrait {
  readonly name: string;
  readonly image: string;
}

const SIZE = 384;

await document.fonts.load(`800 40px ${SIGN_FONT}`, "Çöß");

const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(SIZE, SIZE);
renderer.setPixelRatio(1);
renderer.toneMapping = NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
const environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const photograph = (subject: Group, direction: Vector3, zoom: number): string => {
  const scene = new Scene();
  scene.environment = environment;
  scene.environmentIntensity = 0.45;
  const sun = new DirectionalLight("#fff1d6", 3);
  sun.position.set(3, 5, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.012;
  sun.shadow.camera.left = -2;
  sun.shadow.camera.right = 2;
  sun.shadow.camera.top = 2;
  sun.shadow.camera.bottom = -2;
  const floor = new Mesh(
    new PlaneGeometry(12, 12).rotateX(-Math.PI / 2),
    new ShadowMaterial({ opacity: 0.22 }),
  );
  floor.receiveShadow = true;
  scene.add(sun, new HemisphereLight("#d8ecfa", "#b0a184", 1.1), floor, subject);

  const bounds = new Box3().setFromObject(subject);
  const center = bounds.getCenter(new Vector3());
  const radius = bounds.getSize(new Vector3()).length() / 2;
  const camera = new PerspectiveCamera(24, 1, 0.1, 50);
  camera.position
    .copy(direction)
    .normalize()
    .multiplyScalar((radius / Math.tan(0.209)) * zoom);
  camera.position.add(center);
  camera.lookAt(center);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/webp", 0.9);
};

const landmarkPortraits = PROPERTY_TILES.flatMap((tile): ReadonlyArray<Portrait> => {
  const landmark = landmarkAt(tile);
  if (!landmark) return [];
  for (const part of buildMovingParts().filter((candidate) => candidate.tile === tile)) {
    part.model.position.set(...part.position);
    part.model.rotation.z = 0.5;
    landmark.add(part.model);
  }
  const image = photograph(landmark, new Vector3(0.5, 0.5, 1), 0.9);
  return [{ name: `places/${tile}`, image }];
});

const vehiclePortraits = Vehicle.literals.map((vehicle): Portrait => {
  const { root } = buildVehicle(vehicle);
  for (const beam of root.children.filter((child) => child.userData["beam"])) root.remove(beam);
  return { name: `vehicles/${vehicle}`, image: photograph(root, new Vector3(0.95, 0.5, 1), 0.86) };
});

const portraits = [...landmarkPortraits, ...vehiclePortraits];
for (const { image } of portraits) document.body.append(Object.assign(new Image(), { src: image }));
Object.assign(window, { portraits, ready: true });
