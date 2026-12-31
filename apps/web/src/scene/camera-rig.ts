import { JAM_TILE } from "@wegzoll/game";
import { MathUtils, PerspectiveCamera, Spherical, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { HALF_BOARD, sideRotation } from "./layout.ts";

export interface Shot {
  readonly focus: Vector3;
  readonly azimuth: number;
  readonly polar: number;
  readonly distance: number;
}

export interface Insets {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

const HANDS_OFF_MS = 6000;
const FULL_BOARD_DISTANCE = 25;
const PORTRAIT_ASPECT = 0.8;
const PORTRAIT_TILT = 0.6;
const DAMPING_PER_SECOND = 3;
const NEAREST = 5;
const FARTHEST = 60;

const shortestTurn = (from: number, to: number): number =>
  MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI;

export const overviewShot = (tile: number): Shot => ({
  focus: new Vector3(0, 0, 0),
  azimuth: sideRotation(tile) + 0.22,
  polar: 0.78,
  distance: FULL_BOARD_DISTANCE,
});

export const plazaShot = (tile: number): Shot => ({
  focus: new Vector3(0, 0.2, 0),
  azimuth: sideRotation(tile) + 0.12,
  polar: 0.74,
  distance: 9.5,
});

export const followShot = (position: Vector3): Shot => {
  const outward = Math.atan2(position.x, position.z);
  return {
    focus: position.clone().multiplyScalar(0.86).setY(0.3),
    azimuth: outward + 0.3,
    polar: 0.98,
    distance: 8.4,
  };
};

export const flightShot = (position: Vector3): Shot => ({
  focus: position.clone().multiplyScalar(0.8),
  azimuth: sideRotation(JAM_TILE) + 0.22,
  polar: 0.95,
  distance: 13,
});

export const tileShot = (position: Vector3, tile: number): Shot => ({
  focus: position.clone().multiplyScalar(0.9).setY(0.45),
  azimuth: sideRotation(tile) + 0.28,
  polar: 1.02,
  distance: 7.4,
});

export class CameraRig {
  readonly camera = new PerspectiveCamera(32, 1, 0.5, 160);
  readonly #controls: OrbitControls;
  readonly #focus = new Vector3();
  readonly #orbit = new Spherical(FULL_BOARD_DISTANCE * 1.5, 0.62, -0.5);
  #shot: Shot = overviewShot(0);
  #handsOffAt = 0;
  #isHeld = false;
  #fit = 1;
  #tilt = 1;

  constructor(element: HTMLElement) {
    this.#controls = new OrbitControls(this.camera, element);
    this.#controls.enableDamping = true;
    this.#controls.enablePan = false;
    this.#controls.minDistance = NEAREST;
    this.#controls.maxDistance = FARTHEST;
    this.#controls.maxPolarAngle = 1.36;
    this.#controls.enabled = true;
    this.#controls.addEventListener("start", () => {
      this.#isHeld = true;
    });
    this.#controls.addEventListener("end", () => {
      this.#isHeld = false;
      this.#handsOffAt = performance.now() + HANDS_OFF_MS;
    });
    this.#place();
  }

  aim(shot: Shot): void {
    this.#shot = shot;
  }

  resize(width: number, height: number, insets: Insets): void {
    const freeWidth = Math.max(1, width - insets.left - insets.right);
    const freeHeight = Math.max(1, height - insets.top - insets.bottom);
    this.camera.aspect = width / height;
    this.#tilt = this.camera.aspect < PORTRAIT_ASPECT ? PORTRAIT_TILT : 1;
    const halfTan = Math.tan(MathUtils.degToRad(this.camera.fov / 2));
    const needed = (HALF_BOARD * 1.36) / FULL_BOARD_DISTANCE / halfTan;
    this.#fit = Math.max(1, needed * (height / freeWidth), (needed * 0.9 * height) / freeHeight);
    this.camera.setViewOffset(
      width,
      height,
      (insets.right - insets.left) / 2,
      (insets.bottom - insets.top) / 2,
      width,
      height,
    );
  }

  advance(seconds: number): void {
    if (this.#isHeld || performance.now() < this.#handsOffAt) {
      this.#controls.dampingFactor = 1 - Math.exp(-seconds * DAMPING_PER_SECOND);
      this.#controls.update();
      this.#focus.copy(this.#controls.target);
      this.#orbit.setFromVector3(this.camera.position.clone().sub(this.#focus));
      return;
    }
    const { focus, azimuth, polar, distance } = this.#shot;
    const pull = 1 - Math.exp(-seconds * 2.6);
    const zoomFit = distance >= FULL_BOARD_DISTANCE ? this.#fit : Math.sqrt(this.#fit);
    this.#focus.lerp(focus, pull);
    this.#orbit.theta += shortestTurn(this.#orbit.theta, azimuth) * pull;
    this.#orbit.phi += (polar * this.#tilt - this.#orbit.phi) * pull;
    this.#orbit.radius += (distance * zoomFit - this.#orbit.radius) * pull;
    this.#place();
  }

  #place(): void {
    this.#controls.target.copy(this.#focus);
    this.camera.position.setFromSpherical(this.#orbit).add(this.#focus);
    this.camera.lookAt(this.#focus);
  }

  dispose(): void {
    this.#controls.dispose();
  }
}
