import { create } from "zustand";
import { readStored, writeStored } from "./storage.ts";

export type Language = "en" | "de";

interface Preferences {
  readonly language: Language;
  readonly isMuted: boolean;
  readonly isSharedScreen: boolean;
  readonly setLanguage: (language: Language) => void;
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
  isMuted: readStored("muted") === "true",
  isSharedScreen: readStored("shared-screen") === "true",
  setLanguage: (language) => {
    writeStored("language", language);
    document.documentElement.lang = language;
    set({ language });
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
