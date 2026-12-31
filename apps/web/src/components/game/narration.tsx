import type { Game, GameEvent, TurboFace } from "@wegzoll/contracts";
import { findPlayer, ownerOf, phaseSeconds } from "@wegzoll/game";
import { Dice1, Dice2, Dice3, Dice4, Dice5, Dice6, type LucideIcon } from "lucide-react";
import { type Dictionary, useText } from "~/i18n/index.ts";
import { formatMoney } from "~/lib/money.ts";
import { describeEvent, placeName, playerName } from "~/match/names.ts";
import { useGame, useMatch } from "~/match/store.ts";
import { Countdown } from "../countdown.tsx";
import { VehiclePortrait } from "../vehicle.tsx";
import { MoneyFlow } from "./money-flow.tsx";

const DICE: ReadonlyArray<LucideIcon> = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];

const Die = ({ value }: { readonly value: number }) => {
  const Icon = DICE[value - 1] ?? Dice1;
  return <Icon className="size-9" strokeWidth={2.2} aria-label={String(value)} />;
};

const RollResult = ({
  dice,
  turbo,
}: {
  readonly dice: readonly [number, number];
  readonly turbo: TurboFace | null;
}) => {
  const text = useText();
  return (
    <span className="flex animate-rise flex-wrap items-center gap-1 [animation-delay:1100ms]">
      <Die value={dice[0]} />
      <Die value={dice[1]} />
      {turbo && (
        <span className="rounded-lg bg-town px-2 pt-1 pb-0.5 text-sm font-extrabold">
          {text.turbo[turbo]}
        </span>
      )}
    </span>
  );
};

const describeWait = (text: Dictionary, game: Game): string => {
  const { phase, turn } = game;
  const driver = findPlayer(game, turn.player);
  const name = driver?.name ?? "";
  switch (phase._tag) {
    case "Roll":
      return driver?.jam ? text.waiting.jam(name) : text.waiting.roll(name);
    case "Steer":
      return text.waiting.steer(name);
    case "Card":
      return text.waiting.card(name);
    case "Chai":
      return text.waiting.chai(name);
    case "Toll":
      return phase.collectable
        ? text.waiting.toll(playerName(game, ownerOf(game, phase.tile)), formatMoney(phase.amount))
        : text.waiting.tollMissed(name);
    case "Buy":
      return text.waiting.buy(name, placeName(text, phase.tile));
    case "Manage":
      return text.waiting.manage(name);
    case "Debt": {
      const [debt] = game.debts;
      if (!debt) return text.game.turnOf(name);
      const creditor = findPlayer(game, debt.creditor)?.name ?? text.game.bank;
      return text.debt.owes(playerName(game, debt.debtor), creditor, formatMoney(debt.amount));
    }
    default:
      return text.game.turnOf(name);
  }
};

const narrate = (text: Dictionary, game: Game, event: GameEvent): string | undefined =>
  event._tag === "CardDrawn" || event._tag === "CardAnswered"
    ? text.log.drewCard(findPlayer(game, event.player)?.name ?? "", text.decks[event.deck])
    : describeEvent(text, game, event);

const subjectOf = (event: GameEvent | undefined, game: Game) => {
  const id = event && "player" in event ? event.player : game.turn.player;
  return findPlayer(game, id);
};

export const Announcement = () => {
  const game = useGame();
  const text = useText();
  const current = useMatch((state) => state.current);
  const event = current?.event;
  const subject = subjectOf(event, game);
  if (!subject) return null;
  if (event?._tag === "Paid") {
    return <MoneyFlow key={current?.id} event={event} game={game} text={text} />;
  }
  if (event?._tag === "Rolled") {
    return (
      <div>
        <p className="pt-1 text-lg leading-tight font-extrabold">{text.game.rolls(subject.name)}</p>
        <RollResult key={current?.id} dice={event.dice} turbo={event.turbo} />
      </div>
    );
  }
  const line = event ? narrate(text, game, event) : describeWait(text, game);
  return (
    <p className="pt-1 text-lg leading-tight font-extrabold text-balance">
      {line ?? text.game.turnOf(subject.name)}
    </p>
  );
};

export const Narration = () => {
  const game = useGame();
  const event = useMatch((state) => state.current?.event);
  const isSettled = useMatch((state) => state.isSettled);
  const subject = subjectOf(event, game);
  if (!subject) return null;
  if (event?._tag === "Paid") return <Announcement />;
  return (
    <div className="flex min-h-18 items-center gap-3" aria-live="polite">
      <VehiclePortrait vehicle={subject.vehicle} className="size-16" />
      <div className="min-w-0 grow">
        <Announcement />
      </div>
      {isSettled && <Countdown deadline={game.deadline} total={phaseSeconds(game)} />}
    </div>
  );
};
