import type { Deck, PlayerId, Trick } from "@wegzoll/contracts";
import {
  BOARD_SIZE,
  HOTEL,
  JAM_TILE,
  propertyAt,
  START_SALARY,
  STATION_TILES,
  tileAt,
  UTILITY_TILES,
} from "./board.ts";
import { CARDS } from "./cards.ts";
import { type Context, enter, playerIn } from "./draft.ts";
import { charge, receive } from "./money.ts";
import {
  activePlayers,
  deedAt,
  isExpress,
  levelOf,
  MAX_TRICKS,
  nextTileAfter,
  stepsBetween,
  tilesOwnedBy,
  tollFor,
} from "./queries.ts";
import { pick } from "./random.ts";

type TollRule = "normal" | "double" | "tenfold";

export const drawTrick = (ctx: Context, id: PlayerId): void => {
  const player = playerIn(ctx.game, id);
  if (player.tricks.length >= MAX_TRICKS) return;
  const trick = pick<Trick>(ctx, ["shield", "cruise", "roadblock", "swap", "takeover", "festival"]);
  player.tricks.push(trick);
  ctx.events.push({ _tag: "TrickDrawn", player: id, trick });
};

const passStart = (ctx: Context, id: PlayerId, landed: boolean): void => {
  const { settings, headline } = ctx.game;
  const doubled = landed && settings.doubleStart;
  const factor = (doubled ? 2 : 1) * (headline?.kind === "payday" ? 2 : 1);
  receive(ctx, id, START_SALARY * factor, "start");
  if (isExpress(ctx.game)) drawTrick(ctx, id);
};

const stepsUntilRoadblock = (ctx: Context, from: number, steps: number): number => {
  for (let step = 1; step <= steps; step += 1) {
    if (ctx.game.roadblocks.includes((from + step) % BOARD_SIZE)) return step;
  }
  return steps;
};

export const tow = (ctx: Context, id: PlayerId): void => {
  const player = playerIn(ctx.game, id);
  ctx.events.push({ _tag: "Towed", player: id, from: player.tile });
  player.tile = JAM_TILE;
  player.jam = isExpress(ctx.game) ? 1 : 3;
  ctx.game.turn.rollAgain = false;
  ctx.game.turn.pendingExpress = false;
};

export const drive = (
  ctx: Context,
  id: PlayerId,
  steps: number,
  tollRule: TollRule = "normal",
): void => {
  const player = playerIn(ctx.game, id);
  const from = player.tile;
  const driven = steps > 0 ? stepsUntilRoadblock(ctx, from, steps) : steps;
  player.tile = (from + driven + BOARD_SIZE) % BOARD_SIZE;
  ctx.events.push({ _tag: "Drove", player: id, from, steps: driven });
  if (steps > 0 && ctx.game.roadblocks.includes(player.tile)) {
    ctx.game.roadblocks = ctx.game.roadblocks.filter((tile) => tile !== player.tile);
    ctx.events.push({ _tag: "RoadblockHit", player: id, tile: player.tile });
  }
  if (driven > 0 && from + driven >= BOARD_SIZE) passStart(ctx, id, player.tile === 0);
  land(ctx, id, tollRule);
};

const land = (ctx: Context, id: PlayerId, tollRule: TollRule): void => {
  const { game } = ctx;
  const player = playerIn(game, id);
  const tile = tileAt(player.tile);
  switch (tile.kind) {
    case "street":
    case "station":
    case "utility":
      visitProperty(ctx, id, tollRule);
      return;
    case "tax":
      charge(ctx, id, null, tile.amount, "tax");
      return;
    case "radio":
    case "postcard":
      drawCard(ctx, id, tile.kind);
      return;
    case "tow":
      tow(ctx, id);
      return;
    case "rest":
      if (game.pot > 0) {
        receive(ctx, id, game.pot, "pot");
        game.pot = 0;
      }
      return;
    case "start":
    case "jam":
      return;
  }
};

const visitProperty = (ctx: Context, id: PlayerId, tollRule: TollRule): void => {
  const { game } = ctx;
  const player = playerIn(game, id);
  const deed = game.deeds[player.tile];
  if (!deed) return;
  if (!deed.owner) {
    enter(ctx, { _tag: "Buy", tile: player.tile });
    return;
  }
  if (deed.owner === id) return;
  const diceTotal = game.turn.dice ? game.turn.dice[0] + game.turn.dice[1] : 7;
  const tollByRule = () => {
    const toll = tollFor(game, player.tile, diceTotal);
    if (toll === 0) return 0;
    if (tollRule === "tenfold") return Math.round(diceTotal * 10 * game.tollFactor);
    return tollRule === "double" ? toll * 2 : toll;
  };
  const toll = tollByRule();
  if (toll === 0) return;
  if (player.shield) {
    player.shield = false;
    ctx.events.push({ _tag: "TollWaived", player: id, tile: player.tile });
    return;
  }
  deed.festival = false;
  charge(ctx, id, deed.owner, toll, "toll");
};

const drawCard = (ctx: Context, id: PlayerId, deck: Deck): void => {
  const { game } = ctx;
  const card = game.secrets?.[deck].shift();
  if (!card) throw new Error(`The ${deck} deck is empty`);
  game.secrets?.[deck].push(card);
  ctx.events.push({ _tag: "CardDrawn", player: id, deck, card });
  const player = playerIn(game, id);
  const effect = CARDS[card];
  switch (effect.kind) {
    case "cash":
      if (effect.amount > 0) receive(ctx, id, effect.amount, "card");
      else charge(ctx, id, null, -effect.amount, "card");
      return;
    case "cashEach":
      for (const other of activePlayers(game).filter((candidate) => candidate.id !== id)) {
        if (effect.amount > 0) charge(ctx, other.id, id, effect.amount, "card");
        else charge(ctx, id, other.id, -effect.amount, "card");
      }
      return;
    case "goto":
      drive(ctx, id, stepsBetween(player.tile, effect.tile));
      return;
    case "nearest": {
      const isStation = effect.target === "station";
      const destination = nextTileAfter(isStation ? STATION_TILES : UTILITY_TILES, player.tile);
      const steps = stepsBetween(player.tile, destination);
      drive(ctx, id, steps, isStation ? "double" : "tenfold");
      return;
    }
    case "move":
      drive(ctx, id, effect.steps);
      return;
    case "jam":
      tow(ctx, id);
      return;
    case "pass":
      player.passes += 1;
      return;
    case "repairs": {
      const cost = tilesOwnedBy(game, id)
        .map((tile) => levelOf(game, tile))
        .reduce((sum, level) => sum + (level === HOTEL ? effect.hotel : level * effect.house), 0);
      charge(ctx, id, null, cost, "card");
      return;
    }
  }
};

export const nextUnownedStreet = (ctx: Context, from: number): number | undefined => {
  for (let step = 1; step < BOARD_SIZE; step += 1) {
    const tile = (from + step) % BOARD_SIZE;
    if (propertyAt(tile) && !deedAt(ctx.game, tile)?.owner) return tile;
  }
  return undefined;
};
