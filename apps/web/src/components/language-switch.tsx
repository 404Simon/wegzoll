import { usePreferences } from "~/lib/preferences.ts";

export const LanguageSwitch = () => {
  const { language, setLanguage } = usePreferences();
  return (
    <div className="flex rounded-lg bg-white/90 p-0.5 text-sm font-bold text-gravel shadow-card">
      {(["de", "en"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={language === option}
          onClick={() => setLanguage(option)}
          className="min-h-8 rounded-md px-2.5 pt-0.5 uppercase aria-pressed:bg-highway aria-pressed:text-white"
        >
          {option}
        </button>
      ))}
    </div>
  );
};
