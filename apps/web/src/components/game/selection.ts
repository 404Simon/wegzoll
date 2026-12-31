import type { PlayerId } from "@wegzoll/contracts";
import { create } from "zustand";

interface Selection {
  readonly tile: number | null;
  readonly player: PlayerId | null;
}

export const useSelection = create<Selection>()(() => ({ tile: null, player: null }));

export const showDeed = (tile: number): void => useSelection.setState({ tile });
export const hideDeed = (): void => useSelection.setState({ tile: null });
export const showPlayer = (player: PlayerId): void => useSelection.setState({ player });
export const hidePlayer = (): void => useSelection.setState({ player: null });
