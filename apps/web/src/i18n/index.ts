import { type Language, usePreferences } from "~/lib/preferences.ts";
import { de } from "./de.ts";
import { type Dictionary, en } from "./en.ts";

const DICTIONARIES: Readonly<Record<Language, Dictionary>> = { en, de };

export type { Dictionary };

export const useText = (): Dictionary => DICTIONARIES[usePreferences((state) => state.language)];
