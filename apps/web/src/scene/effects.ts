import {
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { easeInOut, type Timeline } from "./timeline.ts";

const COINS_PER_TRANSFER = 9;
const CONFETTI = 260;
const PUFFS = 48;
const GRAVITY = 3.4;

interface Particle {
  readonly position: Vector3;
  readonly velocity: Vector3;
  readonly spin: Vector3;
  life: number;
  size: number;
  readonly lifetime: number;
}

const dormant = (): Particle => ({
  position: new Vector3(0, -50, 0),
  velocity: new Vector3(),
  spin: new Vector3(),
  life: 0,
  size: 1,
  lifetime: 1,
});

const spread = (amount: number): number => (Math.random() - 0.5) * 2 * amount;

export class Effects {
  readonly root = new Group();
  readonly #coin = new CylinderGeometry(0.075, 0.075, 0.018, 18).rotateX(Math.PI / 2);
  readonly #gold = new MeshStandardMaterial({ color: "#f0b81f", roughness: 0.25, metalness: 0.75 });
  readonly #confetti = new InstancedMesh(
    new PlaneGeometry(0.06, 0.035),
    new MeshBasicMaterial({ side: 2 }),
    CONFETTI,
  );
  readonly #puffs = new InstancedMesh(
    new IcosahedronGeometry(1, 1),
    new MeshStandardMaterial({ color: "#f3f1ea", roughness: 1, transparent: true, opacity: 0.75 }),
    PUFFS,
  );
  readonly #flakes = Array.from({ length: CONFETTI }, dormant);
  readonly #smoke = Array.from({ length: PUFFS }, dormant);
  #nextFlake = 0;
  #nextPuff = 0;

  constructor(
    private readonly timeline: Timeline,
    private readonly labels: HTMLElement,
  ) {
    this.#confetti.frustumCulled = false;
    this.#puffs.frustumCulled = false;
    for (let index = 0; index < CONFETTI; index += 1) this.#confetti.setColorAt(index, new Color());
    this.root.add(this.#confetti, this.#puffs);
  }

  sendCoins(from: Vector3, to: Vector3, duration: number): void {
    const flight = duration * 0.62;
    const height = 1.1 + from.distanceTo(to) * 0.16;
    for (let index = 0; index < COINS_PER_TRANSFER; index += 1) {
      const coin = new Mesh(this.#coin, this.#gold);
      const offset = new Vector3(spread(0.14), 0, spread(0.14));
      coin.castShadow = true;
      coin.visible = false;
      this.root.add(coin);
      this.timeline.add(
        flight,
        (progress) => {
          coin.visible = true;
          coin.position.lerpVectors(from, to, progress).add(offset);
          coin.position.y += 0.3 + Math.sin(progress * Math.PI) * height;
          coin.rotation.set(progress * 9, progress * 13 + index, 0);
          coin.scale.setScalar(Math.min(1, (1 - progress) * 8, progress * 8));
        },
        {
          ease: easeInOut,
          delay: (index / COINS_PER_TRANSFER) * duration * 0.35,
          done: () => this.root.remove(coin),
        },
      );
    }
  }

  burst(
    at: Vector3,
    colors: ReadonlyArray<string>,
    {
      count,
      power,
      size = 1,
    }: { readonly count: number; readonly power: number; readonly size?: number },
  ): void {
    for (let index = 0; index < count; index += 1) {
      const flake = this.#flakes[this.#nextFlake];
      if (!flake) continue;
      flake.position.copy(at);
      flake.velocity.set(spread(1.5), 2.4 + Math.random() * 1.9, spread(1.5)).multiplyScalar(power);
      flake.spin.set(spread(9), spread(9), spread(9));
      flake.life = 2.6;
      flake.size = size;
      const color = colors[index % colors.length] ?? "#ffffff";
      this.#confetti.setColorAt(this.#nextFlake, new Color(color));
      this.#nextFlake = (this.#nextFlake + 1) % CONFETTI;
    }
    if (this.#confetti.instanceColor) this.#confetti.instanceColor.needsUpdate = true;
  }

  puff(at: Vector3, size = 1): void {
    const puff = this.#smoke[this.#nextPuff];
    if (!puff) return;
    puff.position.copy(at).add(new Vector3(spread(0.03), 0, spread(0.03)));
    puff.velocity.set(spread(0.12), 0.24 + Math.random() * 0.16, spread(0.12));
    puff.size = size;
    puff.life = 0.7;
    this.#nextPuff = (this.#nextPuff + 1) % PUFFS;
  }

  label(text: string, tone: "gain" | "loss" | "plain", project: () => Vector3): void {
    const element = document.createElement("span");
    element.className = "scene-label";
    element.dataset["tone"] = tone;
    element.textContent = text;
    this.labels.append(element);
    const place = () => {
      const { x, y } = project();
      element.style.translate = `calc(${x}px - 50%) calc(${y}px - 100%)`;
    };
    place();
    this.timeline.add(
      1500,
      (progress) => {
        place();
        element.style.opacity = String(Math.min(1, progress * 8, (1 - progress) * 4));
        element.style.transform = `translateY(${-46 * progress}px)`;
      },
      { done: () => element.remove() },
    );
  }

  advance(seconds: number): void {
    const matrix = new Matrix4();
    const rotation = new Quaternion();
    const axis = new Vector3();
    const scale = new Vector3();
    for (const [index, flake] of this.#flakes.entries()) {
      if (flake.life > 0) {
        flake.life -= seconds;
        flake.velocity.y -= GRAVITY * seconds;
        flake.velocity.multiplyScalar(1 - 1.4 * seconds);
        flake.position.addScaledVector(flake.velocity, seconds);
      }
      const angle = flake.life * flake.spin.length();
      rotation.setFromAxisAngle(axis.copy(flake.spin).normalize(), angle);
      scale.setScalar(flake.life > 0 ? Math.min(1, flake.life * 2) * flake.size : 0);
      this.#confetti.setMatrixAt(index, matrix.compose(flake.position, rotation, scale));
    }
    for (const [index, puff] of this.#smoke.entries()) {
      if (puff.life > 0) {
        puff.life -= seconds;
        puff.position.addScaledVector(puff.velocity, seconds);
      }
      const age = 1 - puff.life / 0.7;
      scale.setScalar(puff.life > 0 ? puff.size * 0.055 * Math.sin(age * Math.PI) : 0);
      this.#puffs.setMatrixAt(index, matrix.compose(puff.position, rotation.identity(), scale));
    }
    this.#confetti.instanceMatrix.needsUpdate = true;
    this.#puffs.instanceMatrix.needsUpdate = true;
  }
}
