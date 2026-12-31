import type { Player, PlayerId, Trade, TradeSide } from "@wegzoll/contracts";
import { activePlayers, findPlayer, tilesOwnedBy, tradeError, transferFee } from "@wegzoll/game";
import { ArrowDownUp } from "lucide-react";
import { useState } from "react";
import { useText } from "~/i18n/index.ts";
import { formatMoney } from "~/lib/money.ts";
import { placeName } from "~/match/names.ts";
import { act, useGame } from "~/match/store.ts";
import { Money } from "../money.tsx";
import { Button } from "../ui/button.tsx";
import { VehiclePortrait } from "../vehicle.tsx";
import { AmountInput } from "./amount-input.tsx";
import { PlaceTile, PlaceTiles } from "./places.tsx";

interface Draft {
  readonly to: PlayerId;
  readonly give: TradeSide;
  readonly want: TradeSide;
}

const NOTHING: TradeSide = { cash: 0, tiles: [], passes: 0 };

const isNothing = (side: TradeSide): boolean =>
  side.cash === 0 && side.tiles.length === 0 && side.passes === 0;

const toggled = (tiles: ReadonlyArray<number>, tile: number): ReadonlyArray<number> =>
  tiles.includes(tile) ? tiles.filter((other) => other !== tile) : [...tiles, tile];

const SideSummary = ({ title, side }: { readonly title: string; readonly side: TradeSide }) => {
  const text = useText();
  return (
    <div className="rounded-xl bg-verge p-3">
      <h4 className="pb-1 text-sm font-bold text-gravel">{title}</h4>
      <ul className="flex flex-wrap gap-x-4 gap-y-0.5 font-bold">
        {side.tiles.map((tile) => (
          <li key={tile}>{placeName(text, tile)}</li>
        ))}
        {side.cash > 0 && (
          <li>
            <Money amount={side.cash} />
          </li>
        )}
        {side.passes > 0 && (
          <li>
            {side.passes} × {text.trade.passes}
          </li>
        )}
        {isNothing(side) && <li className="font-medium text-gravel">{text.trade.nothing}</li>}
      </ul>
    </div>
  );
};

const Fee = ({ tiles }: { readonly tiles: ReadonlyArray<number> }) => {
  const game = useGame();
  const text = useText();
  const fee = transferFee(game, tiles);
  return fee > 0 ? (
    <p className="text-sm font-medium text-gravel">{text.trade.fee(formatMoney(fee))}</p>
  ) : null;
};

export const TradeOffer = ({
  trade,
  me,
  onCounter,
}: {
  readonly trade: Trade;
  readonly me: Player;
  readonly onCounter?: (trade: Trade) => void;
}) => {
  const game = useGame();
  const text = useText();
  const isIncoming = trade.to === me.id;
  const partner = findPlayer(game, isIncoming ? trade.from : trade.to);
  if (!partner) return null;
  return (
    <article className="grid gap-2 rounded-2xl bg-paper p-3 ring-2 ring-highway">
      <h3 className="flex items-center gap-2 text-lg font-extrabold">
        <VehiclePortrait vehicle={partner.vehicle} className="size-11" />
        <span className="min-w-0">
          {isIncoming ? text.trade.incoming(partner.name) : text.trade.outgoing(partner.name)}
        </span>
      </h3>
      <SideSummary title={text.trade.youGive} side={isIncoming ? trade.want : trade.give} />
      <SideSummary title={text.trade.youGet} side={isIncoming ? trade.give : trade.want} />
      <Fee tiles={isIncoming ? trade.give.tiles : trade.want.tiles} />
      {isIncoming ? (
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => void act({ _tag: "AcceptTrade", trade: trade.id })}>
            {text.trade.accept}
          </Button>
          <Button tone="quiet" onClick={() => void act({ _tag: "CloseTrade", trade: trade.id })}>
            {text.trade.decline}
          </Button>
          {onCounter && (
            <Button
              tone="quiet"
              size="small"
              className="col-span-2"
              onClick={() => {
                onCounter(trade);
                void act({ _tag: "CloseTrade", trade: trade.id });
              }}
            >
              {text.trade.counter}
            </Button>
          )}
        </div>
      ) : (
        <Button
          tone="quiet"
          size="small"
          onClick={() => void act({ _tag: "CloseTrade", trade: trade.id })}
        >
          {text.trade.withdraw}
        </Button>
      )}
    </article>
  );
};

const SideEditor = ({
  title,
  owner,
  side,
  onChange,
}: {
  readonly title: string;
  readonly owner: Player;
  readonly side: TradeSide;
  readonly onChange: (side: TradeSide) => void;
}) => {
  const game = useGame();
  const text = useText();
  const tiles = tilesOwnedBy(game, owner.id);
  return (
    <section className="grid gap-3">
      <h3 className="text-lg font-extrabold">{title}</h3>
      {tiles.length === 0 && <p className="text-gravel">{text.trade.noPlaces}</p>}
      <PlaceTiles>
        {tiles.map((tile) => (
          <PlaceTile
            key={tile}
            tile={tile}
            isSelected={side.tiles.includes(tile)}
            onSelect={() => onChange({ ...side, tiles: toggled(side.tiles, tile) })}
          />
        ))}
      </PlaceTiles>
      <AmountInput
        label={`${title}: ${text.game.cash}`}
        value={side.cash}
        max={owner.cash}
        onChange={(cash) => onChange({ ...side, cash })}
      />
      {owner.passes > 0 && (
        <label className="flex items-center justify-between gap-3 font-semibold">
          {text.trade.passes}
          <input
            type="number"
            min={0}
            max={owner.passes}
            value={side.passes}
            onChange={(event) =>
              onChange({
                ...side,
                passes: Math.min(owner.passes, Math.max(0, event.currentTarget.valueAsNumber || 0)),
              })
            }
            className="h-10 w-20 rounded-lg bg-verge text-center font-bold"
          />
        </label>
      )}
    </section>
  );
};

export const TradePanel = ({ me }: { readonly me: Player }) => {
  const game = useGame();
  const text = useText();
  const partners = activePlayers(game).filter((player) => player.id !== me.id);
  const [draft, setDraft] = useState<Draft | null>(null);
  const partner = draft && findPlayer(game, draft.to);
  const problem = draft ? tradeError(game, { from: me.id, ...draft }) : undefined;
  const isBlank = draft !== null && isNothing(draft.give) && isNothing(draft.want);

  const offer = async () => {
    if (draft && (await act({ _tag: "OfferTrade", ...draft }))) setDraft(null);
  };

  return (
    <div className="grid gap-4">
      {game.trades.map((trade) => (
        <TradeOffer
          key={trade.id}
          trade={trade}
          me={me}
          onCounter={({ from, give, want }) => setDraft({ to: from, give: want, want: give })}
        />
      ))}
      <div>
        <h3 className="pb-2 text-sm font-bold text-gravel">{text.trade.with}</h3>
        <div className="grid grid-cols-2 gap-2">
          {partners.map((player) => (
            <button
              key={player.id}
              type="button"
              aria-pressed={draft?.to === player.id}
              onClick={() =>
                setDraft({ to: player.id, give: draft?.give ?? NOTHING, want: NOTHING })
              }
              className="flex items-center gap-2 rounded-xl bg-verge pr-3 text-left font-bold aria-pressed:bg-town"
            >
              <VehiclePortrait vehicle={player.vehicle} className="size-13" />
              <span className="truncate pt-0.5">{player.name}</span>
            </button>
          ))}
        </div>
      </div>
      {draft && partner && (
        <>
          <SideEditor
            title={text.trade.youGive}
            owner={me}
            side={draft.give}
            onChange={(give) => setDraft({ ...draft, give })}
          />
          <ArrowDownUp className="mx-auto size-7 text-gravel" />
          <SideEditor
            title={text.trade.youGet}
            owner={partner}
            side={draft.want}
            onChange={(want) => setDraft({ ...draft, want })}
          />
          <Fee tiles={draft.want.tiles} />
          {problem && !isBlank && (
            <p className="text-center text-sm font-bold text-halt">{text.errors[problem]}</p>
          )}
          <Button disabled={problem !== undefined} onClick={() => void offer()}>
            {text.trade.offer}
          </Button>
        </>
      )}
    </div>
  );
};
