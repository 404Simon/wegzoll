import { create } from "zustand";

export const useSelection = create<{ readonly tile: number | null }>()(() => ({ tile: null }));

export const showDeed = (tile: number): void => useSelection.setState({ tile });
export const hideDeed = (): void => useSelection.setState({ tile: null });
