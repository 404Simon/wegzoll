import type { CardId, Deck, Game, GameEvent, Player } from "@wegzoll/contracts";
import { cardBalance, CARDS, findPlayer } from "@wegzoll/game";
import {
  Bug,
  Cigarette,
  Clapperboard,
  Disc3,
  FlameKindling,
  Gamepad2,
  type LucideIcon,
  Presentation,
  Printer,
  Radio,
  ServerCrash,
  TrendingDown,
  Tv,
} from "lucide-react";
import { type Dictionary, useText } from "~/i18n/index.ts";
import { formatMoney } from "~/lib/money.ts";
import { act, useGame } from "~/match/store.ts";
import { Button } from "../ui/button.tsx";
import { PlacePortrait } from "./deed.tsx";

interface CardInPlay {
  readonly id: CardId;
  readonly deck: Deck;
  readonly player: Player;
  readonly isAnswered: boolean;
}

export const drawnCard = (
  game: Game,
  event: GameEvent | undefined,
  isSettled: boolean,
): CardInPlay | undefined => {
  if (event?._tag === "CardDrawn" || event?._tag === "CardAnswered") {
    const player = findPlayer(game, event.player);
    const isAnswered = event._tag === "CardAnswered";
    return player && { id: event.card, deck: event.deck, player, isAnswered };
  }
  if (!isSettled || game.phase._tag !== "Card") return undefined;
  const player = findPlayer(game, game.turn.player);
  return player && { id: game.phase.card, deck: game.phase.deck, player, isAnswered: false };
};

type Answer = keyof Dictionary["card"]["stamps"];

const answerTo = (card: CardId, balance: number): Answer => {
  switch (CARDS[card].kind) {
    case "cash":
    case "cashEach":
    case "repairs":
      if (balance === 0) return "nothing";
      return balance > 0 ? "collect" : "pay";
    case "goto":
    case "nearest":
    case "move":
      return "drive";
    case "jam":
      return "jam";
    case "pass":
      return "keep";
  }
};

export const CardAnswer = ({
  card,
  player,
}: {
  readonly card: CardId;
  readonly player: Player;
}) => {
  const game = useGame();
  const text = useText();
  const balance = cardBalance(game, player.id, card);
  return (
    <Button size="large" className="w-full" onClick={() => void act({ _tag: "AnswerCard" })}>
      {text.card.answers[answerTo(card, balance)](formatMoney(Math.abs(balance)))}
    </Button>
  );
};

interface Artwork {
  readonly icon: LucideIcon;
  readonly tone: string;
}

const LEAK: Artwork = { icon: ServerCrash, tone: "bg-halt" };

const ARTWORKS: Partial<Record<CardId, Artwork>> = {
  "postcard-leak-diary": LEAK,
  "postcard-leak-dentist": LEAK,
  "postcard-leak-password": LEAK,
  "postcard-leak-bowling": LEAK,
  "postcard-leak-lawyer": LEAK,
  "postcard-note-ash": { icon: Cigarette, tone: "bg-asphalt" },
  "postcard-note-joni": { icon: Presentation, tone: "bg-highway" },
  "postcard-note-steppi": { icon: Printer, tone: "bg-go" },
  "postcard-note-cardano": { icon: TrendingDown, tone: "bg-halt" },
  "postcard-note-plastic": { icon: FlameKindling, tone: "bg-town-deep" },
  "postcard-paperfish": { icon: Bug, tone: "bg-town-deep" },
  "postcard-torrent-game": { icon: Gamepad2, tone: "bg-highway" },
  "postcard-torrent-movie": { icon: Clapperboard, tone: "bg-asphalt" },
  "postcard-torrent-series": { icon: Tv, tone: "bg-halt" },
  "postcard-torrent-music": { icon: Disc3, tone: "bg-go" },
};

const Picture = ({ card, className }: { readonly card: CardId; readonly className: string }) => {
  const artwork = ARTWORKS[card];
  return (
    <span
      className={`grid size-full place-items-center overflow-hidden ${artwork ? `text-white ${artwork.tone}` : "bg-linear-to-b from-[#8fcbe8] to-[#a9cf7a]"}`}
    >
      {artwork ? (
        <artwork.icon className={className} strokeWidth={1.6} />
      ) : (
        <PlacePortrait tile={13} className={className} />
      )}
    </span>
  );
};

const Postmark = () => (
  <svg
    viewBox="0 0 120 60"
    aria-hidden="true"
    className="absolute top-3 right-12 w-28 -rotate-6 fill-none stroke-ink/55"
    strokeWidth="2"
  >
    <circle cx="30" cy="30" r="26" />
    <circle cx="30" cy="30" r="17" />
    <path d="M60 16q7-6 14 0t14 0 14 0 14 0M60 27q7-6 14 0t14 0 14 0 14 0M60 38q7-6 14 0t14 0 14 0 14 0" />
    <text
      x="30"
      y="34"
      textAnchor="middle"
      className="fill-ink/60 stroke-none text-[9px] font-extrabold"
    >
      WEGZOLL
    </text>
  </svg>
);

const Postcard = ({ card, player }: { readonly card: CardId; readonly player: Player }) => {
  const text = useText();
  return (
    <div className="animate-rise">
      <div className="postcard relative min-h-60 w-full">
        <div className="postcard-front absolute inset-0 rounded-md bg-white p-2.5 shadow-2xl">
          <Picture card={card} className="size-36" />
        </div>
        <div className="postcard-back relative grid min-h-60 grid-cols-[1.75fr_1fr] rounded-md p-4 shadow-2xl">
          <p className="self-center border-r-2 border-ink/20 pr-3 font-handwriting text-[17px] leading-[1.35] text-[#1d3a78] sm:text-xl sm:leading-[1.35]">
            {text.cards[card]}
          </p>
          <div className="flex flex-col justify-between pl-3">
            <span className="stamp h-20 w-16 self-end p-1.5">
              <Picture card={card} className="size-10" />
            </span>
            <address className="grid gap-1 font-handwriting text-base leading-tight text-[#1d3a78] not-italic *:truncate *:border-b-2 *:border-ink/20 *:pt-1">
              <span>{player.name}</span>
              <span>{text.card.address}</span>
              <span>Wegzoll</span>
            </address>
          </div>
          <Postmark />
        </div>
      </div>
    </div>
  );
};

const RadioCard = ({ card }: { readonly card: CardId }) => {
  const text = useText();
  return (
    <div className="w-full animate-flip rounded-2xl bg-asphalt p-5 pt-6 text-white shadow-2xl ring-4 ring-white">
      <div className="flex items-center justify-between border-b-2 border-white/20 pb-3">
        <span className="flex items-center gap-2 pt-0.5 font-bold text-town">
          <Radio className="-mt-1 size-6" />
          {text.decks.radio}
        </span>
        <span className="rounded bg-town px-2 pt-1 text-sm font-extrabold text-ink">98.7</span>
      </div>
      <p className="min-h-28 pt-4 text-2xl leading-snug font-bold text-balance">
        {text.cards[card]}
      </p>
    </div>
  );
};

const Seal = ({ answer }: { readonly answer: Answer }) => {
  const text = useText();
  return (
    <span
      className={`absolute top-1/2 left-1/2 animate-stamp rounded-xl border-5 bg-white px-4 pt-2 pb-1 text-3xl font-extrabold tracking-wider whitespace-nowrap uppercase ${answer === "pay" || answer === "jam" ? "border-halt text-halt" : "border-go text-go"}`}
    >
      {text.card.stamps[answer]}
    </span>
  );
};

export const DrawnCard = ({
  card: { id, deck, player, isAnswered },
  isAnswerable,
}: {
  readonly card: CardInPlay;
  readonly isAnswerable: boolean;
}) => {
  const game = useGame();
  return (
    <div className={`grid w-full gap-3 ${deck === "radio" ? "max-w-88" : "max-w-lg"}`}>
      <div className="relative">
        {deck === "radio" ? <RadioCard card={id} /> : <Postcard card={id} player={player} />}
        {isAnswered && <Seal answer={answerTo(id, cardBalance(game, player.id, id))} />}
      </div>
      {isAnswerable && (
        <div className="pointer-events-auto mx-auto w-full max-w-88 animate-rise">
          <CardAnswer card={id} player={player} />
        </div>
      )}
    </div>
  );
};
