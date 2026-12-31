import type { Phase, Player } from "@wegzoll/contracts";
import {
  activePlayers,
  type BoardTile,
  buildError,
  controlSize,
  demolishError,
  findPlayer,
  isExpress,
  isProperty,
  JAM_FEE,
  MIN_BID,
  mortgageError,
  ownerOf,
  type Property,
  propertyAt,
  regionTiles,
  tileAt,
  tilesOwnedBy,
  tollDue,
  tollFor,
} from "@wegzoll/game";
import { Link } from "@tanstack/react-router";
import { Dices, Flag, Trophy } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useText } from "~/i18n/index.ts";
import { formatMoney } from "~/lib/money.ts";
import { placeName, playerName } from "~/match/names.ts";
import { act, command, useGame, useMatch, useMe } from "~/match/store.ts";
import { Countdown } from "../countdown.tsx";
import { Money } from "../money.tsx";
import { Button, ConsequenceButton } from "../ui/button.tsx";
import { VehiclePortrait } from "../vehicle.tsx";
import { AmountInput } from "./amount-input.tsx";
import { DeedHero } from "./deed.tsx";
import { Narration } from "./narration.tsx";
import { phaseSeconds } from "./phase-seconds.ts";
import { PlaceTile } from "./places.tsx";
import { showDeed } from "./selection.ts";

type PhaseOf<Tag extends Phase["_tag"]> = Extract<Phase, { _tag: Tag }>;

const Heading = ({
  title,
  children,
}: {
  readonly title: string;
  readonly children?: ReactNode;
}) => {
  const game = useGame();
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="truncate pt-1 text-2xl leading-tight font-extrabold">{title}</h2>
        {children && (
          <div className="text-[15px] leading-snug font-medium text-gravel">{children}</div>
        )}
      </div>
      <Countdown deadline={game.deadline} total={phaseSeconds(game)} />
    </div>
  );
};

const RollStep = ({ me }: { readonly me: Player }) => {
  const game = useGame();
  const text = useText();
  if (me.jam === 0) {
    return (
      <>
        <Heading title={text.game.yourTurn} />
        <Button size="large" className="w-full" onClick={() => void act({ _tag: "Roll" })}>
          <Dices className="-mt-1 size-7" />
          {game.turn.rollAgain && game.turn.doubles > 0 ? text.game.rollAgain : text.game.roll}
        </Button>
      </>
    );
  }
  const fee = formatMoney(JAM_FEE);
  return (
    <>
      <Heading title={text.jam.title}>{text.jam.attempts(me.jam)}</Heading>
      <ConsequenceButton
        consequence={me.jam === 1 ? text.jam.lastRollText(fee) : text.jam.rollText}
        onClick={() => void act({ _tag: "Roll" })}
      >
        <Dices className="-mt-1 size-6" />
        {text.game.roll}
      </ConsequenceButton>
      <ConsequenceButton
        tone="secondary"
        consequence={text.jam.payText}
        disabled={me.cash < JAM_FEE}
        onClick={() => void act({ _tag: "PayJam" })}
      >
        {text.jam.pay(fee)}
      </ConsequenceButton>
      {me.passes > 0 && (
        <ConsequenceButton
          tone="secondary"
          consequence={text.jam.payText}
          onClick={() => void act({ _tag: "UsePass" })}
        >
          {text.jam.pass}
        </ConsequenceButton>
      )}
    </>
  );
};

const SpaceHint = ({ space }: { readonly space: Exclude<BoardTile, Property> }) => {
  const text = useText();
  switch (space.kind) {
    case "tow":
      return <span className="text-halt">{text.signs.towed.title}</span>;
    case "tax":
      return (
        <span className="flex gap-1.5 text-halt">
          {text.payReasons.tax}
          <Money amount={space.amount} />
        </span>
      );
    case "radio":
    case "postcard":
      return text.steer.card;
    case "jam":
      return text.steer.jam;
    default:
      return null;
  }
};

const SteerHint = ({ tile }: { readonly tile: number }) => {
  const game = useGame();
  const text = useText();
  const board = tileAt(tile);
  if (!isProperty(board)) return <SpaceHint space={board} />;
  const owner = ownerOf(game, tile);
  if (owner === game.turn.player) return text.steer.yours;
  const [first, second] = game.turn.dice ?? [0, 0];
  return (
    <span className={`flex gap-1.5 ${owner ? "text-halt" : ""}`}>
      {owner ? text.payReasons.toll : text.steer.buy}
      <Money amount={owner ? tollFor(game, tile, first + second) : board.price} />
    </span>
  );
};

const SteerStep = ({ phase }: { readonly phase: PhaseOf<"Steer"> }) => {
  const text = useText();
  return (
    <>
      <Heading title={text.steer.title} />
      <div className="grid gap-2">
        {phase.tiles.map((tile) => (
          <button
            key={tile}
            type="button"
            onClick={() => void act({ _tag: "Steer", tile })}
            className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-highway px-4 text-left text-lg font-bold text-white shadow-[inset_0_0_0_3px_var(--color-highway),inset_0_0_0_4.5px_white] hover:brightness-110"
          >
            <span className="pt-0.5">{placeName(text, tile)}</span>
            <span className="shrink-0 rounded-lg bg-white px-2 pt-1 pb-0.5 text-sm text-ink empty:hidden">
              <SteerHint tile={tile} />
            </span>
          </button>
        ))}
      </div>
    </>
  );
};

const ChaiStep = ({ phase, me }: { readonly phase: PhaseOf<"Chai">; readonly me: Player }) => {
  const game = useGame();
  const text = useText();
  const toll = tollDue(game, me, phase.tollRule);
  const answer = (accept: boolean) => void act({ _tag: "AnswerChai", accept });
  return (
    <>
      <Heading title={text.incidents.chai.title}>{text.incidents.chai.text}</Heading>
      <DeedHero tile={phase.tile} />
      <ConsequenceButton consequence={text.chai.acceptText} onClick={() => answer(true)}>
        {text.chai.accept}
      </ConsequenceButton>
      <ConsequenceButton
        tone="quiet"
        consequence={toll > 0 && text.chai.declineText(formatMoney(toll))}
        onClick={() => answer(false)}
      >
        {text.chai.decline}
      </ConsequenceButton>
    </>
  );
};

const GroupProgress = ({ tile, me }: { readonly tile: number; readonly me: Player }) => {
  const game = useGame();
  const text = useText();
  const property = propertyAt(tile);
  if (property?.kind !== "street") return null;
  const { region } = property;
  const held = regionTiles(region).filter((other) => ownerOf(game, other) === me.id).length;
  const missing = controlSize(game, region) - held - 1;
  if (missing < 0) return null;
  return (
    <p className="text-[15px] leading-snug font-semibold text-gravel">
      {missing === 0
        ? text.buy.completes(text.regions[region])
        : text.buy.missing(missing, text.regions[region])}
    </p>
  );
};

const BuyStep = ({ phase, me }: { readonly phase: PhaseOf<"Buy">; readonly me: Player }) => {
  const game = useGame();
  const text = useText();
  const property = propertyAt(phase.tile);
  const price = property?.price ?? 0;
  const canPay = me.cash >= price;
  const firstToll = property?.kind === "street" ? property.tolls[0] : 25;
  return (
    <>
      <Heading title={text.buy.title}>{!canPay && text.buy.tooDear}</Heading>
      <DeedHero tile={phase.tile} />
      <GroupProgress tile={phase.tile} me={me} />
      <ConsequenceButton
        disabled={!canPay}
        consequence={property?.kind !== "utility" && text.buy.earns(formatMoney(firstToll))}
        onClick={() => void act({ _tag: "Buy" })}
      >
        {text.buy.buy(formatMoney(price))}
      </ConsequenceButton>
      <ConsequenceButton
        tone="quiet"
        consequence={game.settings.auctions && text.buy.auctionText}
        onClick={() => void act({ _tag: "Decline" })}
      >
        {game.settings.auctions ? text.buy.auction : text.buy.skip}
      </ConsequenceButton>
    </>
  );
};

const PlacePicks = ({
  tiles,
  label,
}: {
  readonly tiles: ReadonlyArray<number>;
  readonly label: string;
}) =>
  tiles.length > 0 && (
    <div className="grid gap-2">
      <p className="font-semibold text-gravel">{label}</p>
      <div className="grid grid-cols-3 gap-2">
        {tiles.map((tile) => (
          <PlaceTile key={tile} tile={tile} onSelect={showDeed} />
        ))}
      </div>
    </div>
  );

const ManageStep = ({ me }: { readonly me: Player }) => {
  const game = useGame();
  const text = useText();
  const buildable = tilesOwnedBy(game, me.id).filter((tile) => !buildError(game, me, tile));
  return (
    <>
      <Heading title={text.manage.title} />
      <PlacePicks tiles={buildable} label={text.manage.build} />
      <Button size="large" className="w-full" onClick={() => void act({ _tag: "EndTurn" })}>
        <Flag className="-mt-1 size-6" />
        {text.game.endTurn}
      </Button>
    </>
  );
};

const AuctionStep = ({
  phase,
  me,
}: {
  readonly phase: PhaseOf<"Auction">;
  readonly me: Player | undefined;
}) => {
  const game = useGame();
  const text = useText();
  const leader = findPlayer(game, phase.bidder);
  const hasPassed = me !== undefined && phase.passed.includes(me.id);
  const isLeading = me !== undefined && phase.bidder === me.id;
  return (
    <>
      <Heading title={text.auction.title}>
        {me?.id !== game.turn.player && text.auction.why(playerName(game, game.turn.player))}
      </Heading>
      <DeedHero tile={phase.tile} />
      <div className="flex min-h-14 items-center justify-between rounded-xl bg-verge px-4">
        <span className="flex items-center gap-2 font-semibold">
          {leader && <VehiclePortrait vehicle={leader.vehicle} className="size-10" />}
          {leader ? text.auction.highest(leader.name) : text.auction.noBid}
        </span>
        <Money amount={phase.bid} className="pt-1 text-3xl font-extrabold" />
      </div>
      {me && !me.bankrupt && !hasPassed && !isLeading && (
        <div className="grid grid-cols-4 gap-2">
          {[10, 50, 100].map((raise) => (
            <Button
              key={raise}
              className="px-1"
              disabled={phase.bid + raise > me.cash}
              onClick={() => void act({ _tag: "Bid", amount: phase.bid + raise })}
            >
              {text.auction.raise(formatMoney(raise))}
            </Button>
          ))}
          <Button tone="quiet" className="px-1" onClick={() => void act({ _tag: "PassBid" })}>
            {text.auction.pass}
          </Button>
        </div>
      )}
      {(hasPassed || isLeading) && (
        <p className="text-center font-semibold text-gravel">
          {isLeading ? text.auction.leading : text.auction.passed}
        </p>
      )}
    </>
  );
};

const SealedAuctionStep = ({
  phase,
  me,
}: {
  readonly phase: PhaseOf<"SealedAuction">;
  readonly me: Player | undefined;
}) => {
  const game = useGame();
  const text = useText();
  const price = propertyAt(phase.tile)?.price ?? 0;
  const [amount, setAmount] = useState(() => Math.min(price, me?.cash ?? 0));
  const hasBid = me === undefined || phase.bids.some((bid) => bid.player === me.id);
  const missing = activePlayers(game).length - phase.bids.length;
  return (
    <>
      <Heading title={text.auction.sealedTitle}>{text.auction.sealedText}</Heading>
      <DeedHero tile={phase.tile} />
      {hasBid ? (
        <p className="rounded-xl bg-verge px-4 py-4 text-center font-semibold">
          {me && `${text.auction.submitted}. `}
          {text.auction.waitingFor(missing)}
        </p>
      ) : (
        <>
          <AmountInput
            label={text.auction.sealedTitle}
            value={amount}
            max={me.cash}
            onChange={setAmount}
          />
          <div className="grid grid-cols-[2fr_1fr] gap-2">
            <Button disabled={amount < MIN_BID} onClick={() => void act({ _tag: "Bid", amount })}>
              {text.auction.submit(formatMoney(amount))}
            </Button>
            <Button tone="quiet" onClick={() => void act({ _tag: "PassBid" })}>
              {text.auction.pass}
            </Button>
          </div>
        </>
      )}
    </>
  );
};

const DebtStep = ({ me }: { readonly me: Player | undefined }) => {
  const game = useGame();
  const text = useText();
  const debt = game.debts[0];
  const debtor = debt && findPlayer(game, debt.debtor);
  if (!debt || !debtor) return null;
  const amount = formatMoney(debt.amount);
  if (debtor.id !== me?.id) return <Heading title={text.debt.owes(debtor.name, amount)} />;
  const creditor = findPlayer(game, debt.creditor)?.name ?? text.game.bank;
  const sellable = tilesOwnedBy(game, me.id).filter(
    (tile) => !mortgageError(game, me, tile) || !demolishError(game, me, tile),
  );
  return (
    <>
      <Heading title={text.debt.title(creditor, amount)}>{text.payReasons[debt.reason]}</Heading>
      <p className="rounded-xl bg-halt px-4 pt-3 pb-2 text-center text-xl font-extrabold text-white">
        {text.debt.missing(formatMoney(debt.amount - me.cash))}
      </p>
      <PlacePicks tiles={sellable} label={text.debt.text} />
      <ConsequenceButton
        tone="quiet"
        consequence={isExpress(game) && text.debt.breakdownText}
        onClick={() => void act({ _tag: "GiveUp" })}
      >
        {isExpress(game) ? text.debt.breakdown : text.debt.giveUp}
      </ConsequenceButton>
    </>
  );
};

const OverStep = ({ phase }: { readonly phase: PhaseOf<"Over"> }) => {
  const game = useGame();
  const text = useText();
  const me = useMe();
  const winner = phase.standings[0]?.player ?? null;
  return (
    <>
      <h2 className="pt-1 text-2xl leading-tight font-extrabold text-balance">
        {winner === me?.id ? text.over.youWon : text.over.title(playerName(game, winner))}
      </h2>
      <ol className="grid gap-1.5">
        {phase.standings.map(({ player: id, worth }, index) => {
          const player = findPlayer(game, id);
          if (!player) return null;
          return (
            <li
              key={id}
              className={`flex items-center gap-3 rounded-xl px-3 py-1 font-bold ${index === 0 ? "bg-town" : "bg-verge"}`}
            >
              <span className="w-6 pt-0.5 text-xl font-extrabold">{index + 1}</span>
              <VehiclePortrait vehicle={player.vehicle} className="size-11" />
              <span className="min-w-0 grow truncate">
                {player.name}
                {player.breakdowns > 0 && isExpress(game) && (
                  <span className="block text-xs font-medium">
                    {text.over.breakdowns(player.breakdowns)}
                  </span>
                )}
              </span>
              <Money amount={worth} />
            </li>
          );
        })}
      </ol>
      <Link
        to="/"
        className="py-1 text-center font-bold text-highway underline-offset-4 hover:underline"
      >
        {text.game.backHome}
      </Link>
    </>
  );
};

export const TurnPanel = () => {
  const game = useGame();
  const isSettled = useMatch((state) => state.isSettled);
  const me = useMe();
  const text = useText();
  const { phase } = game;
  const isMyTurn = me !== undefined && game.turn.player === me.id;

  if (me?.autopilot) {
    return (
      <div className="grid gap-3">
        <Heading title={text.game.autopilotOn} />
        <Narration />
        <Button onClick={() => void command({ _tag: "SetAutopilot", seat: me.id, on: false })}>
          {text.game.takeWheel}
        </Button>
      </div>
    );
  }
  const step = () => {
    if (!isSettled) return <Narration />;
    switch (phase._tag) {
      case "Auction":
        return <AuctionStep phase={phase} me={me} />;
      case "SealedAuction":
        return <SealedAuctionStep key={phase.tile} phase={phase} me={me} />;
      case "Debt":
        return <DebtStep me={me} />;
      case "Over":
        return <OverStep phase={phase} />;
      case "Roll":
        return isMyTurn ? <RollStep me={me} /> : <Narration />;
      case "Steer":
        return isMyTurn ? <SteerStep phase={phase} /> : <Narration />;
      case "Chai":
        return isMyTurn ? <ChaiStep phase={phase} me={me} /> : <Narration />;
      case "Buy":
        return isMyTurn ? <BuyStep phase={phase} me={me} /> : <Narration />;
      case "Manage":
        return isMyTurn ? <ManageStep me={me} /> : <Narration />;
    }
  };
  return (
    <div className="grid gap-3">
      {step()}
      {game.round === 1 && (
        <p className="flex items-center gap-2 border-t border-kerb pt-3 text-sm leading-snug font-semibold text-gravel">
          <Trophy className="size-5 shrink-0 text-town-deep" />
          {text.game.goal[game.settings.mode]}
        </p>
      )}
    </div>
  );
};
