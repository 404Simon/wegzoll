import type { Game, GameEvent, Player, PlayerId } from "@wegzoll/contracts";
import { findPlayer, propertyAt } from "@wegzoll/game";
import {
  Armchair,
  HandCoins,
  Megaphone,
  MoonStar,
  ShieldCheck,
  Siren,
  Timer,
  Wrench,
} from "lucide-react";
import type { ReactNode } from "react";
import { type Dictionary, useText } from "~/i18n/index.ts";
import { formatMoney } from "~/lib/money.ts";
import { usePreferences } from "~/lib/preferences.ts";
import { headlineText, placeName, playerName } from "~/match/names.ts";
import { useMatch, useMe } from "~/match/store.ts";
import { VehiclePortrait } from "../vehicle.tsx";
import { PlacePortrait } from "./deed.tsx";
import { drawnCard, DrawnCard } from "./drawn-card.tsx";
import { TRICK_ICONS } from "./tricks.tsx";

const Sign = ({
  icon,
  title,
  text,
}: {
  readonly icon: ReactNode;
  readonly title: string;
  readonly text?: string;
}) => (
  <div className="road-sign flex max-w-md animate-rise items-center gap-4 px-7 py-6">
    <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-white text-highway">
      {icon}
    </span>
    <span className="min-w-0">
      <span className="block pt-0.5 text-2xl leading-tight font-extrabold text-balance">
        {title}
      </span>
      {text && <span className="block pt-1 leading-snug font-medium">{text}</span>}
    </span>
  </div>
);

const IncidentPoster = ({
  event,
  text,
}: {
  readonly event: Extract<GameEvent, { _tag: "IncidentHappened" }>;
  readonly text: Dictionary;
}) => {
  const { title, text: body } = text.incidents[event.incident];
  return (
    <div className="w-96 max-w-full animate-rise rounded-2xl bg-paper p-5 text-center shadow-2xl ring-4 ring-town">
      {propertyAt(event.tile) && <PlacePortrait tile={event.tile} className="mx-auto h-28" />}
      <p className="pt-2 text-sm font-semibold text-gravel">{placeName(text, event.tile)}</p>
      <p className="py-1 text-2xl leading-tight font-extrabold text-balance">{title}</p>
      <p className="text-lg leading-snug font-medium text-balance">{body}</p>
    </div>
  );
};

const AuctionResult = ({
  event,
  game,
  text,
}: {
  readonly event: Extract<GameEvent, { _tag: "AuctionEnded" }>;
  readonly game: Game;
  readonly text: Dictionary;
}) => (
  <div className="w-88 max-w-full animate-rise rounded-2xl bg-paper p-4 shadow-2xl">
    <PlacePortrait tile={event.tile} className="mx-auto h-28" />
    <p className="pt-2 text-center text-sm font-semibold text-gravel">
      {propertyAt(event.tile)?.name}
    </p>
    <p className="pb-1 text-center text-2xl leading-tight font-extrabold text-balance">
      {event.winner
        ? text.auction.sold(playerName(game, event.winner), formatMoney(event.amount))
        : text.auction.unsold}
    </p>
    {event.bids.length > 0 && (
      <ul className="grid gap-1 pt-2">
        {[...event.bids]
          .sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0))
          .map((bid) => (
            <li
              key={bid.player}
              className={`flex justify-between gap-3 rounded-lg px-3 pt-1.5 pb-1 font-bold ${bid.player === event.winner ? "bg-town" : "bg-verge"}`}
            >
              <span className="truncate">{playerName(game, bid.player)}</span>
              <span>{bid.amount ? formatMoney(bid.amount) : text.auction.pass}</span>
            </li>
          ))}
      </ul>
    )}
  </div>
);

const ActorTag = ({
  player,
  isViewer,
}: {
  readonly player: Player;
  readonly isViewer: boolean;
}) => {
  const text = useText();
  return (
    <span className="number-plate relative z-10 -mb-3 flex max-w-full animate-rise items-center gap-1 pr-4 pl-2">
      <VehiclePortrait vehicle={player.vehicle} className="size-11" />
      <span className="truncate pt-1 text-xl leading-tight font-extrabold">
        {isViewer ? text.lobby.you : player.name}
      </span>
    </span>
  );
};

const spotlightFor = (
  event: GameEvent,
  game: Game,
  text: Dictionary,
  viewer: PlayerId | null,
): ReactNode => {
  switch (event._tag) {
    case "IncidentHappened":
      return <IncidentPoster event={event} text={text} />;
    case "AuctionEnded":
      return <AuctionResult event={event} game={game} text={text} />;
    case "TrickPlayed": {
      const Icon = TRICK_ICONS[event.trick];
      const { name, text: body } = text.tricks.items[event.trick];
      return <Sign icon={<Icon className="size-8" />} title={name} text={body} />;
    }
    case "TrickDrawn": {
      if (event.trick === null || event.player !== viewer) return null;
      const Icon = TRICK_ICONS[event.trick];
      const { name, text: body } = text.tricks.items[event.trick];
      return (
        <Sign icon={<Icon className="size-8" />} title={text.tricks.drawn(name)} text={body} />
      );
    }
    case "TollWaived":
      return <Sign icon={<ShieldCheck className="size-8" />} {...text.signs.waived} />;
    case "TollMissed":
      return <Sign icon={<HandCoins className="size-8" />} {...text.signs.tollMissed} />;
    case "SatOut":
      return <Sign icon={<Armchair className="size-8" />} {...text.signs.satOut} />;
    case "Towed":
      return <Sign icon={<Siren className="size-8" />} {...text.signs.towed} />;
    case "WentBankrupt":
      return (
        <Sign
          icon={<Wrench className="size-8" />}
          {...(event.out ? text.signs.bankrupt : text.signs.brokeDown)}
        />
      );
    case "HeadlineChanged": {
      const headline = headlineText(text, event.headline);
      return <Sign icon={<Megaphone className="size-8" />} {...headline} />;
    }
    case "TollsRaised":
      return <Sign icon={<MoonStar className="size-8" />} {...text.tolls.raised(event.factor)} />;
    case "FinalRound":
      return <Sign icon={<Timer className="size-8" />} {...text.tolls.final} />;
    default:
      return null;
  }
};

export const Spotlight = () => {
  const { current, game, isSettled } = useMatch();
  const me = useMe();
  const isSharedScreen = usePreferences((state) => state.isSharedScreen);
  const text = useText();
  if (!game) return null;
  const event = current?.event;
  const viewer = isSharedScreen ? null : (me?.id ?? null);
  const card = drawnCard(game, event, isSettled);
  const content = card ? (
    <DrawnCard
      card={card}
      isAnswerable={isSettled && card.player.id === viewer && !card.player.autopilot}
    />
  ) : (
    event && spotlightFor(event, game, text, viewer)
  );
  if (!content) return null;
  const actor = card?.player ?? (event && "player" in event && findPlayer(game, event.player));
  return (
    <div
      key={card?.id ?? current?.id}
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-[14%] z-30 flex flex-col items-center px-4"
    >
      {actor && <ActorTag player={actor} isViewer={actor.id === viewer} />}
      {content}
    </div>
  );
};
