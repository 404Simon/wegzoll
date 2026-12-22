import { type Language, usePreferences } from "./preferences.ts";

const FORMATTERS: Readonly<Record<Language, Intl.NumberFormat>> = {
  en: new Intl.NumberFormat("en-GB"),
  de: new Intl.NumberFormat("de-DE"),
};

export const formatMoney = (amount: number): string =>
  FORMATTERS[usePreferences.getState().language].format(amount);
