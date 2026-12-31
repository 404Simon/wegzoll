import { create } from "zustand";
import { parseFrameRate } from "./frame-rate.ts";
import { readStored, writeStored } from "./storage.ts";

export type Language = "en" | "de";

interface Preferences {
  readonly language: Language;
  readonly frameRate: number;
  readonly isMuted: boolean;
  readonly isSharedScreen: boolean;
  readonly setLanguage: (language: Language) => void;
  readonly setFrameRate: (frameRate: number) => void;
  readonly toggleMuted: () => void;
  readonly toggleSharedScreen: () => void;
}

const initialLanguage = (): Language => {
  const stored = readStored("language");
  if (stored === "en" || stored === "de") return stored;
  return navigator.language.startsWith("de") ? "de" : "en";
};

export const usePreferences = create<Preferences>()((set, get) => ({
  language: initialLanguage(),
  frameRate: parseFrameRate(readStored("frame-rate")),
  isMuted: readStored("muted") === "true",
  isSharedScreen: readStored("shared-screen") === "true",
  setLanguage: (language) => {
    writeStored("language", language);
    document.documentElement.lang = language;
    set({ language });
  },
  setFrameRate: (frameRate) => {
    writeStored("frame-rate", String(frameRate));
    set({ frameRate });
  },
  toggleMuted: () => {
    const isMuted = !get().isMuted;
    writeStored("muted", String(isMuted));
    set({ isMuted });
  },
  toggleSharedScreen: () => {
    const isSharedScreen = !get().isSharedScreen;
    writeStored("shared-screen", String(isSharedScreen));
    set({ isSharedScreen });
  },
}));

document.documentElement.lang = usePreferences.getState().language;
