import type { Headline, HeadlineKind, Phase, PlayerId, Region } from "@wegzoll/contracts";
import { type Context, enter, playerIn } from "./draft.ts";
import { isDecided, receive, settleNextDebt } from "./money.ts";
import { drawTrick, drive, nextUnownedStreet } from "./movement.ts";
import {
  activePlayers,
  buildError,
  isExpress,
  standings,
  stepsBetween,
  tilesOwnedBy,
} from "./queries.ts";
import { pick } from "./random.ts";

const HEADLINE_BONUS = 100;
const TAILWIND_CASH = 200;
const TRAILING_FACTOR = 2;
const TOLL_STAGES = [
  { from: 0.7, factor: 2 },
  { from: 0.35, factor: 1.5 },
] as const;

const canBuildAnything = (ctx: Context, id: PlayerId): boolean =>
  tilesOwnedBy(ctx.game, id).some((tile) => !buildError(ctx.game, playerIn(ctx.game, id), tile));

const QUESTIONS: ReadonlySet<Phase["_tag"]> = new Set(["Buy", "Card", "Chai", "Toll"]);

const isWaitingForAnswer = ({ game, deadlineStale }: Context): boolean =>
  QUESTIONS.has(game.phase._tag) && deadlineStale;

export const progress = (ctx: Context): void => {
  const { game } = ctx;
  for (;;) {
    if (isDecided(ctx)) return finish(ctx);
    if (game.debts.length > 0) {
      if (settleNextDebt(ctx)) continue;
      return enter(ctx, { _tag: "Debt" });
    }
    const { turn } = game;
    const player = playerIn(game, turn.player);
    if (player.bankrupt) return nextTurn(ctx);
    if (isWaitingForAnswer(ctx)) return;
    if (turn.pendingSteps > 0) {
      const steps = turn.pendingSteps;
      turn.pendingSteps = 0;
      drive(ctx, player.id, steps);
      continue;
    }
    if (turn.pendingExpress) {
      turn.pendingExpress = false;
      const target = nextUnownedStreet(ctx, player.tile);
      if (target !== undefined) drive(ctx, player.id, stepsBetween(player.tile, target));
      continue;
    }
    if (turn.rollAgain) return enter(ctx, { _tag: "Roll" });
    if (isExpress(game) && !canBuildAnything(ctx, player.id)) return nextTurn(ctx);
    return enter(ctx, { _tag: "Manage" });
  }
};

export const startTurn = (ctx: Context, player: PlayerId): void => {
  ctx.game.turn = {
    player,
    doubles: 0,
    dice: null,
    rollAgain: false,
    trickPlayed: false,
    tradeOffered: false,
    builds: 0,
    pendingSteps: 0,
    pendingExpress: false,
  };
  ctx.events.push({ _tag: "TurnStarted", player, round: ctx.game.round });
  enter(ctx, { _tag: "Roll" });
};

export const nextTurn = (ctx: Context): void => {
  const { players, turn } = ctx.game;
  const current = players.findIndex((player) => player.id === turn.player);
  const following = [...players.slice(current + 1), ...players.slice(0, current + 1)];
  const next = following.find((player) => !player.bankrupt);
  if (!next) return finish(ctx);
  const wrapped = players.indexOf(next) <= current;
  if (wrapped && !startRound(ctx)) return finish(ctx);
  if (next.sitsOut) {
    next.sitsOut = false;
    turn.player = next.id;
    ctx.events.push({ _tag: "SatOut", player: next.id });
    nextTurn(ctx);
    return;
  }
  startTurn(ctx, next.id);
};

const startRound = (ctx: Context): boolean => {
  const { game } = ctx;
  if (game.finalRound) return false;
  game.round += 1;
  if (!isExpress(game) || game.endsAt === null) return true;
  if (ctx.now >= game.endsAt) {
    game.finalRound = true;
    ctx.events.push({ _tag: "FinalRound" });
  }
  raiseTolls(ctx, game.endsAt);
  changeHeadline(ctx);
  sendTailwind(ctx);
  return true;
};

const raiseTolls = (ctx: Context, endsAt: number): void => {
  const { game } = ctx;
  const elapsed = 1 - (endsAt - ctx.now) / (game.settings.minutes * 60_000);
  const factor = TOLL_STAGES.find((stage) => elapsed >= stage.from)?.factor ?? 1;
  if (factor <= game.tollFactor) return;
  game.tollFactor = factor;
  ctx.events.push({ _tag: "TollsRaised", factor });
};

const changeHeadline = (ctx: Context): void => {
  const kind = pick<HeadlineKind>(ctx, ["festival", "closure", "bonus", "sale", "payday"]);
  const isRegional = kind === "festival" || kind === "closure";
  const region = isRegional
    ? pick<Region>(ctx, ["rome", "benelux", "swabia", "syria", "bavaria", "france", "uk", "norway"])
    : null;
  const headline: Headline = { kind, region };
  ctx.game.headline = { ...headline };
  ctx.events.push({ _tag: "HeadlineChanged", headline });
  if (kind !== "bonus") return;
  for (const player of activePlayers(ctx.game)) {
    receive(ctx, player.id, HEADLINE_BONUS, "headline");
  }
};

const sendTailwind = (ctx: Context): void => {
  const ranking = standings(ctx.game);
  const leader = ranking[0];
  const last = ranking.at(-1);
  if (!leader || !last || last.worth * TRAILING_FACTOR > leader.worth) return;
  receive(ctx, last.player, TAILWIND_CASH, "tailwind");
  drawTrick(ctx, last.player);
};

const finish = (ctx: Context): void => {
  const final = standings(ctx.game);
  ctx.events.push({ _tag: "GameEnded", standings: final });
  enter(ctx, { _tag: "Over", standings: final });
};
