import { type BoardTile, tileAt } from "@wegzoll/game";
import { CanvasTexture, SRGBColorSpace } from "three";
import { REGION_COLORS } from "~/lib/palette.ts";

export const SIGN_FONT = '"Overpass Variable", "Overpass", sans-serif';

const CELL_WIDTH = 384;
const CELL_HEIGHT = 372;
const COLUMNS = 8;
const ROWS = 5;
const INK = "#1c2126";
const PAPER = "#f2f3ee";
const BLUE = "#0f4c9c";
const YELLOW = "#f7c600";

export interface AtlasCell {
  readonly u: number;
  readonly v: number;
  readonly width: number;
  readonly height: number;
}

export const atlasCell = (tile: number): AtlasCell => ({
  u: (tile % COLUMNS) / COLUMNS,
  v: 1 - (Math.floor(tile / COLUMNS) + 1) / ROWS,
  width: 1 / COLUMNS,
  height: 1 / ROWS,
});

type Pen = CanvasRenderingContext2D;

const roundedPanel = (pen: Pen, inset: number, radius: number, fill: string): void => {
  pen.fillStyle = fill;
  pen.beginPath();
  pen.roundRect(inset, inset, CELL_WIDTH - inset * 2, CELL_HEIGHT - inset * 2, radius);
  pen.fill();
};

const outline = (pen: Pen, inset: number, radius: number, color: string, width: number): void => {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.beginPath();
  pen.roundRect(inset, inset, CELL_WIDTH - inset * 2, CELL_HEIGHT - inset * 2, radius);
  pen.stroke();
};

const wrap = (pen: Pen, text: string, limit: number): ReadonlyArray<string> => {
  const pieces = text.split(/(?<=-)| /u);
  const lines: Array<string> = [];
  for (const piece of pieces) {
    const last = lines.at(-1);
    const joined = last === undefined ? piece : `${last}${last.endsWith("-") ? "" : " "}${piece}`;
    if (last !== undefined && pen.measureText(joined).width <= limit)
      lines[lines.length - 1] = joined;
    else lines.push(piece);
  }
  return lines;
};

const fitText = (
  pen: Pen,
  text: string,
  y: number,
  size: number,
  weight: number,
  maxLines: number,
): void => {
  const limit = CELL_WIDTH - 44;
  let fitted = size;
  let lines: ReadonlyArray<string> = [];
  for (; fitted > 18; fitted -= 2) {
    pen.font = `${weight} ${fitted}px ${SIGN_FONT}`;
    lines = wrap(pen, text, limit);
    const widest = Math.max(...lines.map((line) => pen.measureText(line).width));
    if (lines.length <= maxLines && widest <= limit) break;
  }
  const top = y - ((lines.length - 1) * fitted) / 2;
  for (const [index, line] of lines.entries()) {
    pen.fillText(line, CELL_WIDTH / 2, top + index * fitted * 1.02);
  }
};

const drawProperty = (
  pen: Pen,
  name: string,
  place: string,
  price: number,
  band: string,
  symbol?: string,
): void => {
  pen.fillStyle = PAPER;
  pen.fillRect(0, 0, CELL_WIDTH, CELL_HEIGHT);
  pen.fillStyle = band;
  pen.fillRect(0, 0, CELL_WIDTH, 140);
  pen.fillStyle = "rgb(0 0 0 / 14%)";
  pen.fillRect(0, 134, CELL_WIDTH, 6);
  if (symbol) {
    pen.fillStyle = "#ffffff";
    pen.font = `800 84px ${SIGN_FONT}`;
    pen.fillText(symbol, CELL_WIDTH / 2, 76);
  }
  pen.fillStyle = INK;
  fitText(pen, name, 194, 50, 800, 2);
  pen.font = `500 28px ${SIGN_FONT}`;
  pen.fillStyle = "#59616a";
  pen.fillText(place, CELL_WIDTH / 2, 262);
  pen.fillStyle = INK;
  pen.font = `700 36px ${SIGN_FONT}`;
  pen.fillText(price.toLocaleString("en"), CELL_WIDTH / 2, 303);
};

const drawRadio = (pen: Pen): void => {
  roundedPanel(pen, 0, 0, PAPER);
  roundedPanel(pen, 26, 34, BLUE);
  outline(pen, 38, 25, "#ffffff", 6);
  pen.strokeStyle = YELLOW;
  pen.lineWidth = 16;
  pen.lineCap = "round";
  for (const radius of [52, 88, 124]) {
    pen.beginPath();
    pen.arc(CELL_WIDTH / 2 - 62, 252, radius, -Math.PI / 2 + 0.08, -0.08);
    pen.stroke();
  }
  pen.fillStyle = "#ffffff";
  pen.beginPath();
  pen.arc(CELL_WIDTH / 2 - 62, 252, 20, 0, Math.PI * 2);
  pen.fill();
};

const drawPostcard = (pen: Pen): void => {
  roundedPanel(pen, 0, 0, PAPER);
  pen.save();
  pen.translate(CELL_WIDTH / 2, CELL_HEIGHT / 2);
  pen.rotate(-0.09);
  pen.fillStyle = "#ffffff";
  pen.shadowColor = "rgb(0 0 0 / 30%)";
  pen.shadowBlur = 16;
  pen.shadowOffsetY = 6;
  pen.fillRect(-150, -98, 300, 196);
  pen.shadowColor = "transparent";
  pen.fillStyle = "#7fc8ea";
  pen.fillRect(-138, -86, 150, 172);
  pen.fillStyle = "#f7c600";
  pen.beginPath();
  pen.arc(-22, -46, 20, 0, Math.PI * 2);
  pen.fill();
  pen.fillStyle = "#3a9d4c";
  pen.beginPath();
  pen.moveTo(-138, 86);
  pen.lineTo(-138, 34);
  pen.lineTo(-84, -26);
  pen.lineTo(-34, 32);
  pen.lineTo(-10, 8);
  pen.lineTo(12, 30);
  pen.lineTo(12, 86);
  pen.fill();
  pen.fillStyle = "#e5403a";
  pen.fillRect(94, -84, 42, 50);
  pen.strokeStyle = "#8b939b";
  pen.lineWidth = 5;
  for (const y of [-2, 26, 54]) {
    pen.beginPath();
    pen.moveTo(32, y);
    pen.lineTo(132, y);
    pen.stroke();
  }
  pen.restore();
};

const drawStart = (pen: Pen): void => {
  roundedPanel(pen, 0, 0, "#187a43");
  outline(pen, 18, 26, "#ffffff", 8);
  pen.fillStyle = "#ffffff";
  pen.beginPath();
  pen.moveTo(66, 186);
  pen.lineTo(160, 104);
  pen.lineTo(160, 156);
  pen.lineTo(318, 156);
  pen.lineTo(318, 216);
  pen.lineTo(160, 216);
  pen.lineTo(160, 268);
  pen.fill();
  pen.font = `800 54px ${SIGN_FONT}`;
  pen.fillText("+200", CELL_WIDTH / 2 + 30, 316);
};

const triangle = (pen: Pen, draw: () => void): void => {
  roundedPanel(pen, 0, 0, PAPER);
  pen.lineJoin = "round";
  pen.beginPath();
  pen.moveTo(CELL_WIDTH / 2, 62);
  pen.lineTo(CELL_WIDTH / 2 + 142, 304);
  pen.lineTo(CELL_WIDTH / 2 - 142, 304);
  pen.closePath();
  pen.fillStyle = "#ffffff";
  pen.strokeStyle = "#d8232a";
  pen.lineWidth = 32;
  pen.stroke();
  pen.fill();
  draw();
};

const drawJam = (pen: Pen): void =>
  triangle(pen, () => {
    pen.fillStyle = INK;
    for (const [x, y, size] of [
      [192, 168, 0.62],
      [162, 214, 0.78],
      [222, 254, 0.95],
    ] as const) {
      pen.beginPath();
      pen.roundRect(x - 40 * size, y - 14 * size, 80 * size, 30 * size, 8);
      pen.roundRect(x - 27 * size, y - 34 * size, 54 * size, 26 * size, 8);
      pen.fill();
      pen.fillStyle = "#d8232a";
      pen.fillRect(x - 34 * size, y - 6 * size, 13 * size, 9 * size);
      pen.fillRect(x + 21 * size, y - 6 * size, 13 * size, 9 * size);
      pen.fillStyle = INK;
    }
  });

const drawRest = (pen: Pen): void => {
  roundedPanel(pen, 0, 0, PAPER);
  roundedPanel(pen, 30, 34, BLUE);
  outline(pen, 44, 24, "#ffffff", 7);
  pen.fillStyle = "#ffffff";
  pen.font = `800 230px ${SIGN_FONT}`;
  pen.fillText("P", CELL_WIDTH / 2, CELL_HEIGHT / 2 + 14);
};

const drawTow = (pen: Pen): void => {
  roundedPanel(pen, 0, 0, PAPER);
  const middle = CELL_HEIGHT / 2;
  pen.beginPath();
  pen.arc(CELL_WIDTH / 2, middle, 138, 0, Math.PI * 2);
  pen.fillStyle = BLUE;
  pen.fill();
  pen.strokeStyle = "#d8232a";
  pen.lineWidth = 32;
  pen.stroke();
  for (const angle of [Math.PI / 4, -Math.PI / 4]) {
    pen.beginPath();
    pen.moveTo(CELL_WIDTH / 2 - Math.cos(angle) * 134, middle - Math.sin(angle) * 134);
    pen.lineTo(CELL_WIDTH / 2 + Math.cos(angle) * 134, middle + Math.sin(angle) * 134);
    pen.stroke();
  }
};

const drawTax = (pen: Pen, amount: number, tax: "resort" | "vignette"): void => {
  roundedPanel(pen, 0, 0, PAPER);
  roundedPanel(pen, 28, 30, tax === "resort" ? "#ffffff" : YELLOW);
  outline(pen, 40, 20, INK, 7);
  pen.fillStyle = INK;
  if (tax === "resort") {
    pen.beginPath();
    pen.arc(CELL_WIDTH / 2, 178, 72, Math.PI, 0);
    pen.fillStyle = "#e5403a";
    pen.fill();
    pen.fillStyle = "#ffffff";
    pen.beginPath();
    pen.arc(CELL_WIDTH / 2, 178, 72, Math.PI * 1.33, Math.PI * 1.67);
    pen.lineTo(CELL_WIDTH / 2, 178);
    pen.fill();
    pen.fillStyle = INK;
    pen.fillRect(CELL_WIDTH / 2 - 5, 104, 10, 134);
  } else {
    pen.font = `800 128px ${SIGN_FONT}`;
    pen.fillText("27", CELL_WIDTH / 2, 164);
  }
  pen.font = `800 62px ${SIGN_FONT}`;
  pen.fillText(`−${amount}`, CELL_WIDTH / 2, 288);
};

const drawTile = (pen: Pen, tile: BoardTile): void => {
  switch (tile.kind) {
    case "street":
      drawProperty(pen, tile.name, tile.place, tile.price, REGION_COLORS[tile.region]);
      return;
    case "station":
      drawProperty(pen, tile.name, tile.place, tile.price, "#3d454d", "S");
      return;
    case "utility":
      drawProperty(pen, tile.name, tile.place, tile.price, "#5f8f8a", "≈");
      return;
    case "tax":
      drawTax(pen, tile.amount, tile.tax);
      return;
    case "radio":
      drawRadio(pen);
      return;
    case "postcard":
      drawPostcard(pen);
      return;
    case "start":
      drawStart(pen);
      return;
    case "jam":
      drawJam(pen);
      return;
    case "rest":
      drawRest(pen);
      return;
    case "tow":
      drawTow(pen);
      return;
  }
};

export const drawFascia = (text: string, ink: string, background: string): CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 112;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser cannot draw on a canvas");
  pen.fillStyle = background;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = ink;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.font = `800 92px ${SIGN_FONT}`;
  pen.fillText(text, canvas.width / 2, canvas.height / 2 + 8);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

export const buildSignAtlas = (): CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = CELL_WIDTH * COLUMNS;
  canvas.height = CELL_HEIGHT * ROWS;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser cannot draw on a canvas");
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  for (let tile = 0; tile < COLUMNS * ROWS; tile += 1) {
    pen.save();
    pen.translate((tile % COLUMNS) * CELL_WIDTH, Math.floor(tile / COLUMNS) * CELL_HEIGHT);
    pen.beginPath();
    pen.rect(0, 0, CELL_WIDTH, CELL_HEIGHT);
    pen.clip();
    drawTile(pen, tileAt(tile));
    pen.restore();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};
