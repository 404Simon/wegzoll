import {
  BackSide,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type Scene,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  type Vector3,
} from "three";
import { Kit } from "./kit.ts";
import { materials } from "./materials.ts";

const CLOUD_CLEARANCE = 17;
const HOUR_TOLERANCE = 0.0005;

interface Mood {
  readonly zenith: string;
  readonly horizon: string;
  readonly floor: string;
  readonly sun: string;
  readonly sunPower: number;
  readonly sunHeight: number;
  readonly sunAngle: number;
  readonly sky: string;
  readonly ground: string;
  readonly fill: number;
  readonly reflections: number;
  readonly lights: number;
}

const DAY: Mood = {
  zenith: "#6fb4dc",
  horizon: "#dcecf0",
  floor: "#b9d3d9",
  sun: "#fff1d6",
  sunPower: 3.1,
  sunHeight: 17,
  sunAngle: 0.75,
  sky: "#d8ecfa",
  ground: "#b0a184",
  fill: 1.15,
  reflections: 0.42,
  lights: 0,
};

const DUSK: Mood = {
  zenith: "#5a6fa8",
  horizon: "#ffc48a",
  floor: "#c98f7e",
  sun: "#ff9f55",
  sunPower: 3,
  sunHeight: 7.5,
  sunAngle: -0.55,
  sky: "#ffd3ae",
  ground: "#7a5a66",
  fill: 0.8,
  reflections: 0.3,
  lights: 0.75,
};

const NIGHT: Mood = {
  zenith: "#0a1430",
  horizon: "#2a3f6b",
  floor: "#16233f",
  sun: "#9db8ff",
  sunPower: 1.5,
  sunHeight: 15,
  sunAngle: -1.9,
  sky: "#5674b8",
  ground: "#1c2236",
  fill: 1.35,
  reflections: 0.2,
  lights: 1,
};

const mixColor = (target: Color, from: string, to: string, amount: number): Color =>
  target.set(from).lerp(new Color(to), amount);
const mix = (from: number, to: number, amount: number): number => from + (to - from) * amount;

export class Atmosphere {
  readonly root = new Group();
  readonly #sun = new DirectionalLight();
  readonly #fill = new HemisphereLight();
  readonly #clouds: ReadonlyArray<Group>;
  readonly #sky = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: new Color() },
      horizon: { value: new Color() },
      floor: { value: new Color() },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 zenith;
      uniform vec3 horizon;
      uniform vec3 floor;
      varying vec3 direction;
      void main() {
        float height = normalize(direction).y;
        vec3 above = mix(horizon, zenith, smoothstep(0.0, 0.7, height));
        gl_FragColor = vec4(mix(above, floor, smoothstep(0.0, -0.75, height)), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  #hour = 0;
  #targetHour = 0;

  constructor(
    private readonly scene: Scene,
    shadowSize: number,
  ) {
    this.#sun.castShadow = true;
    this.#sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.#sun.shadow.radius = 5;
    this.#sun.shadow.bias = -0.0004;
    this.#sun.shadow.normalBias = 0.025;
    const { camera } = this.#sun.shadow;
    camera.left = -13.5;
    camera.right = 13.5;
    camera.top = 13.5;
    camera.bottom = -13.5;
    camera.near = 1;
    camera.far = 60;
    const floor = new Mesh(
      new PlaneGeometry(90, 90).rotateX(-Math.PI / 2),
      new ShadowMaterial({ opacity: 0.13 }),
    );
    floor.position.y = -0.43;
    floor.receiveShadow = true;
    this.#clouds = [
      [-10.5, 4.8, -9.5, 1.15],
      [10.8, 5.4, -10.4, 0.9],
      [12, 4.4, 8.2, 0.75],
      [-12.2, 5, 6.8, 0.85],
    ].map(([x = 0, y = 0, z = 0, size = 1]) => {
      const cloud = buildCloud(size);
      cloud.position.set(x, y, z);
      return cloud;
    });
    this.root.add(
      new Mesh(new SphereGeometry(70, 32, 20), this.#sky),
      this.#sun,
      this.#fill,
      floor,
      ...this.#clouds,
    );
    this.#apply();
  }

  get isChanging(): boolean {
    return Math.abs(this.#targetHour - this.#hour) >= HOUR_TOLERANCE;
  }

  setHour(hour: number, immediately = false): void {
    this.#targetHour = hour;
    if (immediately) {
      this.#hour = hour;
      this.#apply();
    }
  }

  advance(seconds: number, elapsed: number, eye: Vector3): void {
    for (const [index, cloud] of this.#clouds.entries()) {
      const presence = eye.distanceTo(cloud.position) < CLOUD_CLEARANCE ? 0.001 : 1;
      cloud.scale.setScalar(MathUtils.damp(cloud.scale.x, presence, 5, seconds));
      cloud.position.y += Math.sin(elapsed * 0.4 + index * 2) * 0.054 * seconds;
      cloud.position.x += Math.sin(elapsed * 0.09 + index * 1.7) * 0.096 * seconds;
    }
    if (!this.isChanging) return;
    this.#hour += (this.#targetHour - this.#hour) * Math.min(1, seconds * 0.7);
    this.#apply();
  }

  #apply(): void {
    const [from, to, amount] =
      this.#hour < 0.5
        ? ([DAY, DUSK, this.#hour * 2] as const)
        : ([DUSK, NIGHT, this.#hour * 2 - 1] as const);
    const { zenith, horizon, floor } = this.#sky.uniforms;
    if (zenith) mixColor(zenith.value as Color, from.zenith, to.zenith, amount);
    if (horizon) mixColor(horizon.value as Color, from.horizon, to.horizon, amount);
    if (floor) mixColor(floor.value as Color, from.floor, to.floor, amount);
    mixColor(this.#sun.color, from.sun, to.sun, amount);
    this.#sun.intensity = mix(from.sunPower, to.sunPower, amount);
    const angle = mix(from.sunAngle, to.sunAngle, amount);
    const height = mix(from.sunHeight, to.sunHeight, amount);
    this.#sun.position.set(Math.sin(angle) * 14, height, Math.cos(angle) * 14);
    mixColor(this.#fill.color, from.sky, to.sky, amount);
    mixColor(this.#fill.groundColor, from.ground, to.ground, amount);
    this.#fill.intensity = mix(from.fill, to.fill, amount);
    this.scene.environmentIntensity = mix(from.reflections, to.reflections, amount);
    const lights = mix(from.lights, to.lights, amount);
    materials.glow.emissiveIntensity = lights * 1.7;
    materials.beam.opacity = lights * 0.55;
    materials.beam.visible = lights > 0;
  }
}

const buildCloud = (size: number): Group => {
  const kit = new Kit();
  for (const [x, y, z, radius] of [
    [0, 0, 0, 0.62],
    [0.62, -0.06, 0.1, 0.46],
    [-0.62, -0.08, 0.05, 0.44],
    [0.24, 0.22, -0.1, 0.42],
    [-0.26, 0.16, 0.12, 0.4],
    [1.04, -0.14, 0, 0.28],
    [-1, -0.16, 0, 0.27],
  ] as const) {
    kit.rock(radius * size, "#ffffff", { x: x * size, y: y * size, z: z * size }, 0.72);
  }
  const cloud = kit.build();
  for (const child of cloud.children) {
    if (!(child instanceof Mesh)) continue;
    child.material = new MeshStandardMaterial({ color: "#ffffff", roughness: 1 });
    child.receiveShadow = false;
  }
  return cloud;
};
