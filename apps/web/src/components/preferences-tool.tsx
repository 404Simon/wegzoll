import { Settings } from "lucide-react";
import { useId, useState } from "react";
import { useText } from "~/i18n/index.ts";
import { FRAME_RATES } from "~/lib/frame-rate.ts";
import { usePreferences } from "~/lib/preferences.ts";
import { Choice, Toggle } from "./ui/choice.tsx";
import { Dialog } from "./ui/dialog.tsx";
import { Tool } from "./ui/tool.tsx";

const LANGUAGES = [
  { value: "de", label: "Deutsch" },
  { value: "en", label: "English" },
] as const;

const FrameRateSlider = () => {
  const { frameRate, setFrameRate } = usePreferences();
  const text = useText();
  const id = useId();
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm font-semibold">
        <label htmlFor={id}>{text.preferences.frameRate}</label>
        <output htmlFor={id}>{text.preferences.framesPerSecond(frameRate)}</output>
      </div>
      <input
        id={id}
        type="range"
        min={FRAME_RATES.min}
        max={FRAME_RATES.max}
        step={FRAME_RATES.step}
        value={frameRate}
        aria-describedby={`${id}-hint`}
        onChange={(event) => setFrameRate(event.currentTarget.valueAsNumber)}
        className="h-8 w-full accent-highway"
      />
      <p id={`${id}-hint`} className="text-sm leading-snug text-gravel">
        {text.preferences.frameRateHint}
      </p>
    </div>
  );
};

export const PreferencesTool = () => {
  const { language, setLanguage, isMuted, toggleMuted } = usePreferences();
  const text = useText();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Tool icon={Settings} label={text.preferences.title} onClick={() => setIsOpen(true)} />
      <Dialog title={text.preferences.title} isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <div className="grid gap-4">
          <Choice
            label={text.preferences.language}
            value={language}
            options={LANGUAGES}
            onChange={setLanguage}
          />
          <Toggle label={text.game.sound} isOn={!isMuted} onChange={toggleMuted} />
          <FrameRateSlider />
        </div>
      </Dialog>
    </>
  );
};
