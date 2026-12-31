import type { Game, GameEvent, PlayerId } from "@wegzoll/contracts";
import { BOARD_SIZE } from "@wegzoll/game";
import {
  NeutralToneMapping,
  type BufferGeometry,
  CanvasTexture,
  Group,
  type Material,
  Mesh,
  PCFShadowMap,
  PMREMGenerator,
  Plane,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Timer,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { VEHICLE_COLORS } from "~/lib/palette.ts";
import { FramePacer } from "~/lib/frame-rate.ts";
import { formatMoney } from "~/lib/money.ts";
import { Atmosphere } from "./atmosphere.ts";
import { buildBoard, PLAZA_TOP } from "./board.ts";
import {
  CameraRig,
  flightShot,
  followShot,
  type Insets,
  overviewShot,
  plazaShot,
  tileShot,
} from "./camera-rig.ts";
import { Dice } from "./dice.ts";
import { Effects } from "./effects.ts";
import { landmarkAt } from "./landmarks/index.ts";
import { gardenAt, tileFrame, TILE_TOP } from "./layout.ts";
import { buildMovingParts, type MovingPart } from "./moving-parts.ts";
import { Properties } from "./properties.ts";
import { buildSignAtlas, SIGN_FONT } from "./signs.ts";
import { buildTerrain, GROUND } from "./terrain.ts";
import { Timeline } from "./timeline.ts";
import { Traffic } from "./traffic.ts";

const MAX_FRAME_SECONDS = 0.1;
const CALM_SHADOW_MS = 100;
const CONFETTI_COLORS = ["#e5403a", "#f5c211", "#3a86dc", "#3a9d4c", "#ffffff", "#f07f1e"];
const CLICK_TOLERANCE = 6;

export interface WorldOptions {
  readonly isCompact: boolean;
  readonly onTile?: (tile: number) => void;
}

const drawEmblem = (): CanvasTexture => {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser cannot draw on a canvas");
  pen.translate(size / 2, size / 2);
  pen.fillStyle = "#ffffff";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.beginPath();
  pen.moveTo(-150, 330);
  pen.lineTo(-42, -330);
  pen.lineTo(42, -330);
  pen.lineTo(150, 330);
  pen.fill();
  pen.fillStyle = "#0f4c9c";
  for (const [y, width, height] of [
    [-300, 9, 46],
    [-200, 13, 62],
    [170, 25, 96],
  ] as const) {
    pen.fillRect(-width / 2, y, width, height);
  }
  pen.fillRect(-420, -104, 840, 208);
  pen.fillStyle = "#f7c600";
  pen.beginPath();
  pen.roundRect(-410, -88, 820, 176, 26);
  pen.fill();
  pen.strokeStyle = "#1c2126";
  pen.lineWidth = 9;
  pen.beginPath();
  pen.roundRect(-397, -75, 794, 150, 17);
  pen.stroke();
  pen.fillStyle = "#1c2126";
  pen.font = `800 138px ${SIGN_FONT}`;
  pen.fillText("Wegzoll", 0, 14);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

export class World {
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #timeline = new Timeline();
  readonly #timer = new Timer();
  readonly #pacer = new FramePacer();
  readonly #rig: CameraRig;
  readonly #atmosphere: Atmosphere;
  readonly #effects: Effects;
  readonly #traffic: Traffic;
  readonly #properties: Properties;
  readonly #dice: Dice;
  readonly #parts: ReadonlyArray<MovingPart>;
  readonly #labels = document.createElement("div");
  readonly #driverTag = document.createElement("div");
  readonly #resizer: ResizeObserver;
  readonly #abort = new AbortController();
  #insets: Insets = { left: 0, right: 0, top: 0, bottom: 0 };
  #hasSynced = false;
  #shadowsDrawnAt = -CALM_SHADOW_MS;

  static async create(host: HTMLElement, options: WorldOptions): Promise<World> {
    await Promise.all([
      document.fonts.load(`800 40px ${SIGN_FONT}`, "Çöß"),
      document.fonts.load(`500 40px ${SIGN_FONT}`, "Çöß"),
    ]);
    return new World(host, options);
  }

  private constructor(
    private readonly host: HTMLElement,
    private readonly options: WorldOptions,
  ) {
    this.#renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, options.isCompact ? 1.75 : 2));
    this.#renderer.shadowMap.enabled = true;
    this.#renderer.shadowMap.autoUpdate = false;
    this.#renderer.shadowMap.type = PCFShadowMap;
    this.#renderer.toneMapping = NeutralToneMapping;
    this.#renderer.toneMappingExposure = 0.92;
    this.#renderer.domElement.className = "scene-canvas";
    this.#labels.className = "scene-labels";
    this.#driverTag.className = "driver-tag";
    this.#labels.append(this.#driverTag);
    host.append(this.#renderer.domElement, this.#labels);

    const environment = new PMREMGenerator(this.#renderer);
    this.#scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
    environment.dispose();

    this.#rig = new CameraRig(this.#renderer.domElement);
    this.#atmosphere = new Atmosphere(this.#scene, options.isCompact ? 1536 : 3072);
    this.#effects = new Effects(this.#timeline, this.#labels);
    this.#traffic = new Traffic(this.#timeline, this.#effects);
    this.#properties = new Properties(this.#timeline);
    this.#dice = new Dice(this.#timeline);
    this.#parts = buildMovingParts();
    this.#scene.add(
      this.#atmosphere.root,
      buildBoard(buildSignAtlas(), drawEmblem()),
      buildTerrain(),
      this.#buildLandmarks(),
      this.#properties.root,
      this.#traffic.root,
      this.#dice.root,
      this.#effects.root,
    );

    this.#resizer = new ResizeObserver(() => this.#resize());
    this.#resizer.observe(host);
    this.#resize();
    this.#listen();
    this.#timer.connect(document);
    this.#renderer.setAnimationLoop((time) => this.#frame(time));
  }

  setInsets(insets: Insets): void {
    this.#insets = insets;
    this.#resize();
  }

  setFrameRate(frameRate: number): void {
    this.#pacer.setFrameRate(frameRate);
  }

  setHour(hour: number): void {
    this.#atmosphere.setHour(hour, !this.#hasSynced);
  }

  sync(game: Game): void {
    this.#properties.sync(game);
    this.#traffic.sync(game);
    this.#driverTag.textContent =
      game.players.find((player) => player.id === this.#traffic.active)?.name ?? "";
    this.#properties.mark(game.phase._tag === "Steer" ? game.phase.tiles : []);
    if (this.#hasSynced) return;
    this.#hasSynced = true;
    this.#aimAtPlayer(game);
  }

  play(event: GameEvent, duration: number, game: Game): void {
    switch (event._tag) {
      case "TurnStarted":
      case "SatOut":
        this.#aimAtPlayer(game, event.player);
        return;
      case "Rolled": {
        const from = this.#traffic.positionOf(event.player);
        this.#rig.aim(plazaShot(this.#tileOf(game, event.player)));
        this.#dice.throw(event.dice, event.turbo, from, duration);
        return;
      }
      case "Drove":
        this.#traffic.drive(event.player, event.from, event.steps, duration);
        return;
      case "Towed":
        this.#traffic.tow(event.player, duration);
        return;
      case "Swapped":
        this.#rig.aim(overviewShot(event.to));
        this.#traffic.swap(event.player, event.target, duration);
        return;
      case "Paid":
        this.#showPayment(event, duration);
        return;
      case "TollWaived":
        this.#labelPlayer(event.player, formatMoney(0), "gain");
        return;
      case "Bought":
        this.#celebrate(event.tile, event.player, game);
        this.#labelPlayer(event.player, `−${formatMoney(event.price)}`, "loss");
        return;
      case "IncidentHappened":
      case "AuctionStarted":
        this.focus(event.tile);
        return;
      case "AuctionEnded":
        if (event.winner) this.#celebrate(event.tile, event.winner, game);
        return;
      case "Built": {
        const { center } = tileFrame(event.tile);
        this.#rig.aim(tileShot(center, event.tile));
        this.#effects.puff(center.clone().setY(TILE_TOP + 0.1), 2.4);
        return;
      }
      case "TrickPlayed":
        if (event.tile !== null) {
          this.#rig.aim(tileShot(tileFrame(event.tile).center, event.tile));
        }
        return;
      case "HeadlineChanged":
      case "TollsRaised":
      case "FinalRound":
        this.#rig.aim(overviewShot(0));
        return;
      case "GameEnded":
        this.#finale();
        return;
      default:
    }
  }

  focus(tile: number): void {
    this.#rig.aim(tileShot(tileFrame(tile).center, tile));
  }

  dispose(): void {
    this.#abort.abort();
    this.#resizer.disconnect();
    this.#renderer.setAnimationLoop(null);
    this.#rig.dispose();
    this.#timer.dispose();
    const materials = new Set<Material>();
    const geometries = new Set<BufferGeometry>();
    this.#scene.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      geometries.add(node.geometry as BufferGeometry);
      for (const material of [node.material].flat() as ReadonlyArray<Material>) {
        materials.add(material);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    this.#renderer.dispose();
    this.#renderer.domElement.remove();
    this.#labels.remove();
  }

  #buildLandmarks(): Group {
    const landmarks = new Group();
    const place = (model: Group, tile: number) => {
      const garden = new Group();
      const { rotation } = tileFrame(tile);
      const { center, scale } = gardenAt(tile);
      garden.position.copy(center).setY(GROUND);
      garden.rotation.y = rotation;
      garden.scale.setScalar(scale);
      garden.add(model);
      landmarks.add(garden);
    };
    for (let tile = 0; tile < BOARD_SIZE; tile += 1) {
      const model = landmarkAt(tile);
      if (model) place(model, tile);
    }
    for (const part of this.#parts) {
      const mount = new Group();
      part.model.position.set(...part.position);
      mount.add(part.model);
      place(mount, part.tile);
    }
    return landmarks;
  }

  #refreshShadows(time: number, isMoving: boolean): void {
    if (!isMoving && time - this.#shadowsDrawnAt < CALM_SHADOW_MS) return;
    this.#shadowsDrawnAt = time;
    this.#renderer.shadowMap.needsUpdate = true;
  }

  #frame(time: number): void {
    if (!this.#pacer.isDue(time)) return;
    const isMoving = this.#timeline.isBusy || this.#atmosphere.isChanging;
    this.#timer.update(time);
    const seconds = Math.min(this.#timer.getDelta(), MAX_FRAME_SECONDS);
    const elapsed = this.#timer.getElapsed();
    this.#timeline.advance(seconds * 1000);
    this.#effects.advance(seconds);
    this.#traffic.advance(seconds, elapsed);
    this.#properties.advance(elapsed);
    this.#atmosphere.advance(seconds, elapsed, this.#rig.camera.position);
    for (const part of this.#parts) part.model.rotation.z += part.speed * seconds;
    const { driving, flying } = this.#traffic;
    if (flying) this.#rig.aim(flightShot(this.#traffic.positionOf(flying)));
    if (driving) this.#rig.aim(followShot(this.#traffic.positionOf(driving)));
    this.#rig.advance(seconds);
    this.#refreshShadows(time, isMoving);
    this.#renderer.render(this.#scene, this.#rig.camera);
    this.#placeDriverTag();
  }

  #resize(): void {
    const { clientWidth, clientHeight } = this.host;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.#renderer.setSize(clientWidth, clientHeight);
    this.#rig.resize(clientWidth, clientHeight, this.#insets);
  }

  #listen(): void {
    const canvas = this.#renderer.domElement;
    const pressed = new Vector2();
    const { signal } = this.#abort;
    canvas.addEventListener("pointerdown", (event) => pressed.set(event.clientX, event.clientY), {
      signal,
    });
    canvas.addEventListener(
      "pointerup",
      (event) => {
        if (pressed.distanceTo(new Vector2(event.clientX, event.clientY)) > CLICK_TOLERANCE) return;
        const tile = this.#tileUnder(event);
        if (tile !== undefined) this.options.onTile?.(tile);
      },
      { signal },
    );
  }

  #tileUnder(event: PointerEvent): number | undefined {
    const bounds = this.#renderer.domElement.getBoundingClientRect();
    const pointer = new Vector2(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    );
    const ray = new Raycaster();
    ray.setFromCamera(pointer, this.#rig.camera);
    const hit = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -TILE_TOP), new Vector3());
    if (!hit) return undefined;
    for (let tile = 0; tile < BOARD_SIZE; tile += 1) {
      const { center, rotation, width } = tileFrame(tile);
      const local = hit
        .clone()
        .sub(center)
        .applyAxisAngle(new Vector3(0, 1, 0), -rotation);
      const depth = local.z > -2.6 && local.z < 1.2;
      if (Math.abs(local.x) <= width / 2 && depth) return tile;
    }
    return undefined;
  }

  #tileOf(game: Game, id: PlayerId): number {
    return game.players.find((player) => player.id === id)?.tile ?? 0;
  }

  #aimAtPlayer(game: Game, id: PlayerId = game.turn.player): void {
    this.#rig.aim(overviewShot(this.#tileOf(game, id)));
  }

  #celebrate(tile: number, id: PlayerId, game: Game): void {
    const { center } = tileFrame(tile);
    const player = game.players.find((candidate) => candidate.id === id);
    const color = player ? VEHICLE_COLORS[player.vehicle] : "#ffffff";
    this.#rig.aim(tileShot(center, tile));
    this.#effects.burst(center.clone().setY(0.5), [color, "#ffffff", "#f7c600"], {
      count: 60,
      power: 0.7,
    });
  }

  #finale(): void {
    this.#rig.aim(overviewShot(0));
    for (let volley = 0; volley < 8; volley += 1) {
      const angle = volley * 2.4;
      const at = new Vector3(Math.cos(angle) * 4, 1, Math.sin(angle) * 4);
      this.#timeline.add(1, () => undefined, {
        delay: volley * 420,
        done: () => this.#effects.burst(at, CONFETTI_COLORS, { count: 65, power: 1.7, size: 3.2 }),
      });
    }
  }

  #showPayment(event: Extract<GameEvent, { _tag: "Paid" }>, duration: number): void {
    const bank = new Vector3(0, PLAZA_TOP, 0);
    const from = event.from ? this.#traffic.positionOf(event.from) : bank;
    const to = event.to ? this.#traffic.positionOf(event.to) : bank;
    this.#effects.sendCoins(from, to, duration);
    if (event.from) this.#labelPlayer(event.from, `−${formatMoney(event.amount)}`, "loss");
    if (event.to) this.#labelPlayer(event.to, `+${formatMoney(event.amount)}`, "gain");
  }

  #labelPlayer(id: PlayerId, text: string, tone: "gain" | "loss"): void {
    this.#effects.label(text, tone, () => this.#projectAbove(id));
  }

  #placeDriverTag(): void {
    const { active } = this.#traffic;
    if (active === undefined) return;
    const { x, y } = this.#projectAbove(active);
    this.#driverTag.style.translate = `calc(${x}px - 50%) calc(${y}px - 100%)`;
  }

  #projectAbove(id: PlayerId): Vector3 {
    const at = this.#traffic.positionOf(id);
    at.y += this.#traffic.heightOf(id) + 0.25;
    return this.#project(at);
  }

  #project(point: Vector3): Vector3 {
    const { clientWidth, clientHeight } = this.host;
    const projected = point.project(this.#rig.camera);
    return projected.set(
      ((projected.x + 1) / 2) * clientWidth,
      ((1 - projected.y) / 2) * clientHeight,
      projected.z,
    );
  }
}
