import type { Player } from "@wegzoll/contracts";
import { findPlayer, isExpress, netWorth } from "@wegzoll/game";
import { useText } from "~/i18n/index.ts";
import { useGame } from "~/match/store.ts";
import { Money } from "../money.tsx";
import { Dialog } from "../ui/dialog.tsx";
import { Stat } from "../ui/stat.tsx";
import { VehiclePortrait } from "../vehicle.tsx";
import { PlaceGrid } from "./places.tsx";
import { hidePlayer, useSelection } from "./selection.ts";

const Belongings = ({ player }: { readonly player: Player }) => {
  const game = useGame();
  const text = useText();
  return (
    <>
      <VehiclePortrait vehicle={player.vehicle} className="mx-auto -mt-4 size-32" />
      <dl className="grid grid-cols-2 gap-2 pb-4">
        <Stat label={text.game.cash}>
          <Money amount={player.cash} />
        </Stat>
        <Stat label={text.game.worth}>
          <Money amount={netWorth(game, player.id)} />
        </Stat>
        <Stat label={text.trade.passes}>{player.passes}</Stat>
        {isExpress(game) && <Stat label={text.tricks.title}>{player.tricks.length}</Stat>}
      </dl>
      <PlaceGrid player={player} />
    </>
  );
};

export const PlayerDialog = () => {
  const game = useGame();
  const player = findPlayer(
    game,
    useSelection((state) => state.player),
  );
  return (
    <Dialog title={player?.name ?? ""} isOpen={player !== undefined} onClose={hidePlayer}>
      {player && <Belongings player={player} />}
    </Dialog>
  );
};
