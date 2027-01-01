import { useState } from "react";
import { isExpress } from "@wegzoll/game";
import { useText } from "~/i18n/index.ts";
import { usePreferences } from "~/lib/preferences.ts";
import { useGame, useMe } from "~/match/store.ts";
import type { Insets } from "~/scene/camera-rig.ts";
import { BoardScene } from "../game/board-scene.tsx";
import { Minimap } from "../game/minimap.tsx";
import { PlaceGrid } from "../game/places.tsx";
import { TradeOffer, TradePanel } from "../game/trade.tsx";
import { TrickHand } from "../game/tricks.tsx";
import { TurnPanel } from "../game/turn-panel.tsx";
import { Button } from "../ui/button.tsx";
import { Dialog } from "../ui/dialog.tsx";
import { News } from "./news.tsx";
import { PlayerList } from "./players.tsx";
import { MatchTools, RoundSign } from "./status-bar.tsx";

const PLAYING: Insets = { left: 300, right: 370, top: 60, bottom: 0 };
const WATCHING: Insets = { left: 300, right: 0, top: 60, bottom: 0 };

const PrivateDock = () => {
  const me = useMe();
  const game = useGame();
  const text = useText();
  const [isTrading, setIsTrading] = useState(false);
  if (!me) return null;
  const incoming = game.trades.filter((trade) => trade.to === me.id);
  return (
    <aside className="absolute top-18 right-2 bottom-2 flex w-92 flex-col gap-3 overflow-y-auto p-2">
      <section className="shrink-0 rounded-3xl bg-paper p-4 shadow-card">
        <TurnPanel />
      </section>
      {isExpress(game) && (
        <section className="shrink-0 rounded-3xl bg-paper p-4 shadow-card">
          <TrickHand player={me} />
        </section>
      )}
      {!isTrading && incoming.map((trade) => <TradeOffer key={trade.id} trade={trade} me={me} />)}
      <section className="min-h-36 overflow-y-auto rounded-3xl bg-paper p-4 shadow-card">
        <header className="flex items-center justify-between pb-3">
          <h2 className="pt-1 text-lg font-extrabold">{text.tabs.places}</h2>
          {game.phase._tag !== "Over" && !me.bankrupt && (
            <Button tone="quiet" size="small" onClick={() => setIsTrading(true)}>
              {text.trade.title}
            </Button>
          )}
        </header>
        <PlaceGrid player={me} />
      </section>
      <Dialog title={text.trade.title} isOpen={isTrading} onClose={() => setIsTrading(false)}>
        <TradePanel me={me} />
      </Dialog>
    </aside>
  );
};

const PublicTurn = () => (
  <div className="absolute right-4 bottom-4 w-88 rounded-3xl bg-paper p-4 shadow-card">
    <TurnPanel />
  </div>
);

export const BoardView = () => {
  const me = useMe();
  const isSharedScreen = usePreferences((state) => state.isSharedScreen);
  const isPlaying = me !== undefined && !isSharedScreen;
  return (
    <main className="fixed inset-0 overflow-hidden">
      <BoardScene insets={isPlaying ? PLAYING : WATCHING} />
      <header className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-4 *:pointer-events-auto">
        <RoundSign />
        <MatchTools isCompact={false} />
      </header>
      <aside className="pointer-events-none absolute top-18 bottom-2 left-2 flex w-78 flex-col justify-between gap-1 *:pointer-events-auto">
        <div className="min-h-0 overflow-y-auto p-2">
          <PlayerList />
          <div className="mt-3 rounded-2xl bg-paper/92 p-3 shadow-card has-[ul:empty]:hidden">
            <News limit={7} />
          </div>
        </div>
        <div className="shrink-0 p-2">
          <Minimap />
        </div>
      </aside>
      {isPlaying ? <PrivateDock /> : <PublicTurn />}
    </main>
  );
};
