import type { Player } from "@wegzoll/contracts";
import { isExpress } from "@wegzoll/game";
import {
  Handshake,
  LandPlot,
  type LucideIcon,
  Map as MapIcon,
  Megaphone,
  Navigation,
  Users,
} from "lucide-react";
import { useState } from "react";
import { type Dictionary, useText } from "~/i18n/index.ts";
import { VEHICLE_COLORS } from "~/lib/palette.ts";
import { headlineText, placeName } from "~/match/names.ts";
import { useGame, useMe } from "~/match/store.ts";
import type { Insets } from "~/scene/camera-rig.ts";
import { BoardScene } from "../game/board-scene.tsx";
import { PlaceGrid } from "../game/places.tsx";
import { TradeOffer, TradePanel } from "../game/trade.tsx";
import { TrickHand } from "../game/tricks.tsx";
import { TurnPanel } from "../game/turn-panel.tsx";
import { MatchClock } from "../countdown.tsx";
import { CountingMoney } from "../money.tsx";
import { VehiclePortrait } from "../vehicle.tsx";
import { News } from "./news.tsx";
import { PlayerList } from "./players.tsx";
import { MatchTools } from "./status-bar.tsx";

const ABOVE_PANEL: Insets = { left: 0, right: 0, top: 0, bottom: 110 };

type Tab = keyof Dictionary["tabs"];

const TABS: ReadonlyArray<readonly [Tab, LucideIcon]> = [
  ["drive", Navigation],
  ["places", LandPlot],
  ["trade", Handshake],
  ["players", Users],
  ["board", MapIcon],
];

const SPECTATOR_TABS = TABS.filter(([tab]) => tab !== "places" && tab !== "trade");

const Dashboard = ({ me }: { readonly me: Player }) => {
  const text = useText();
  return (
    <header
      className="relative flex items-center gap-1 overflow-hidden px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white"
      style={{
        background: `linear-gradient(100deg, var(--color-asphalt) 45%, ${VEHICLE_COLORS[me.vehicle]})`,
      }}
    >
      <VehiclePortrait vehicle={me.vehicle} className="-my-2 -ml-2 size-20" />
      <div className="min-w-0 grow">
        <p className="truncate leading-tight font-bold">{me.name}</p>
        <p className="truncate text-sm font-medium text-white/75">{placeName(text, me.tile)}</p>
      </div>
      <CountingMoney amount={me.cash} className="pt-1 text-3xl font-extrabold" />
    </header>
  );
};

const RoundLine = () => {
  const game = useGame();
  const text = useText();
  return (
    <div className="flex items-center justify-between gap-2 pb-3">
      <p className="flex items-baseline gap-2 font-extrabold">
        {game.finalRound ? text.game.finalRound : text.game.round(game.round)}
        {game.endsAt !== null && !game.finalRound && (
          <span className="font-semibold text-gravel">
            <MatchClock endsAt={game.endsAt} />
          </span>
        )}
      </p>
      <MatchTools isCompact />
    </div>
  );
};

const Conditions = () => {
  const game = useGame();
  const text = useText();
  const headline = game.headline && headlineText(text, game.headline);
  if (!headline) return null;
  return (
    <p className="mb-3 flex items-center gap-3 rounded-2xl bg-highway-soft px-4 pt-2.5 pb-2 text-sm leading-tight font-medium">
      <Megaphone className="size-5 shrink-0 text-highway" />
      <span className="grow">
        <strong className="block font-extrabold">{headline.title}</strong>
        {headline.text}
      </span>
      {game.tollFactor > 1 && (
        <span className="shrink-0 rounded-md bg-town px-2 pt-1 pb-0.5 font-extrabold">
          {text.game.tollFactor(game.tollFactor)}
        </span>
      )}
    </p>
  );
};

export const Controller = () => {
  const me = useMe();
  const game = useGame();
  const text = useText();
  const [tab, setTab] = useState<Tab>(me ? "drive" : "board");
  const incoming = game.trades.filter((trade) => trade.to === me?.id);
  const content = () => {
    switch (tab) {
      case "drive":
        return (
          <>
            <RoundLine />
            <Conditions />
            {incoming.map((trade) => (
              <div key={trade.id} className="pb-3">
                {me && <TradeOffer trade={trade} me={me} />}
              </div>
            ))}
            <section className="rounded-3xl bg-paper p-4 shadow-card">
              <TurnPanel />
            </section>
            {me && isExpress(game) && (
              <section className="mt-3 rounded-3xl bg-paper p-4 shadow-card">
                <TrickHand player={me} />
              </section>
            )}
            <section className="px-1 pt-4">
              <News limit={8} />
            </section>
          </>
        );
      case "places":
        return me && <PlaceGrid player={me} />;
      case "trade":
        return (
          me &&
          !me.bankrupt && (
            <section className="rounded-3xl bg-paper p-4 shadow-card">
              <TradePanel me={me} />
            </section>
          )
        );
      case "players":
        return <PlayerList hasWorth />;
      case "board":
        return null;
    }
  };
  return (
    <main className="fixed inset-0 flex flex-col bg-verge">
      {me && <Dashboard me={me} />}
      <div className="relative min-h-0 grow overflow-y-auto">
        {tab === "board" ? (
          <>
            <BoardScene insets={ABOVE_PANEL} />
            <section className="absolute inset-x-3 bottom-3 mx-auto max-w-lg rounded-3xl bg-paper p-4 shadow-card">
              <TurnPanel isCompact />
            </section>
          </>
        ) : (
          <div className="mx-auto max-w-lg p-4">{content()}</div>
        )}
      </div>
      <nav className="flex shrink-0 bg-paper pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_-12px_rgb(0_0_0/40%)]">
        {(me ? TABS : SPECTATOR_TABS).map(([name, Icon]) => (
          <button
            key={name}
            type="button"
            aria-current={tab === name ? "page" : undefined}
            onClick={() => setTab(name)}
            className="relative flex min-h-16 grow basis-0 flex-col items-center justify-center gap-1 text-xs font-bold text-gravel aria-[current=page]:text-highway"
          >
            <Icon className="size-6" strokeWidth={tab === name ? 2.8 : 2} />
            {text.tabs[name]}
            {name === "trade" && incoming.length > 0 && (
              <span className="absolute top-1.5 left-1/2 ml-2 grid size-5 place-items-center rounded-full bg-halt pt-0.5 text-[11px] text-white">
                {incoming.length}
              </span>
            )}
          </button>
        ))}
      </nav>
    </main>
  );
};
