import type { Mode, Settings } from "@wegzoll/contracts";
import { Hourglass, Route } from "lucide-react";
import { useText } from "~/i18n/index.ts";
import { Choice, Toggle } from "./ui/choice.tsx";

export const DEFAULT_SETTINGS: Settings = {
  mode: "classic",
  startingCash: 1500,
  turnSeconds: 0,
  auctions: true,
  restStopPot: false,
  doubleStart: false,
  manualTolls: false,
  minutes: 15,
};

const withMode = (settings: Settings, mode: Mode): Settings => ({
  ...settings,
  mode,
  turnSeconds: mode === "express" ? 20 : 0,
});

const MODE_ICONS = { classic: Route, express: Hourglass } as const;

interface SettingsFormProps {
  readonly settings: Settings;
  readonly isDisabled?: boolean;
  readonly onChange: (settings: Settings) => void;
}

export const ModePicker = ({ settings, isDisabled = false, onChange }: SettingsFormProps) => {
  const text = useText();
  return (
    <div className="grid grid-cols-2 gap-2">
      {(["classic", "express"] as const).map((mode) => {
        const Icon = MODE_ICONS[mode];
        return (
          <button
            key={mode}
            type="button"
            disabled={isDisabled}
            aria-pressed={settings.mode === mode}
            onClick={() => onChange(withMode(settings, mode))}
            className="flex flex-col items-start gap-1 rounded-xl bg-verge p-3 text-left transition disabled:pointer-events-none aria-pressed:bg-highway aria-pressed:text-white aria-pressed:shadow-[inset_0_0_0_3px_var(--color-highway),inset_0_0_0_4.5px_white]"
          >
            <span className="flex items-center gap-2 text-lg leading-none font-extrabold">
              <Icon className="size-5" strokeWidth={2.6} />
              <span className="pt-1">{text.modes[mode].name}</span>
            </span>
            <span className="text-[13px] leading-snug font-medium opacity-85">
              {text.modes[mode].text}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export const SettingsForm = ({ settings, isDisabled = false, onChange }: SettingsFormProps) => {
  const text = useText();
  const isExpress = settings.mode === "express";
  return (
    <div className="grid gap-3">
      <ModePicker settings={settings} isDisabled={isDisabled} onChange={onChange} />
      {isExpress && (
        <Choice
          label={text.settings.clock}
          value={settings.minutes}
          options={([15, 20] as const).map((value) => ({
            value,
            label: text.settings.minutes(value),
          }))}
          isDisabled={isDisabled}
          onChange={(minutes) => onChange({ ...settings, minutes })}
        />
      )}
      <Choice
        label={text.settings.startingCash}
        value={settings.startingCash}
        options={([1000, 1500, 2000] as const).map((value) => ({ value, label: String(value) }))}
        isDisabled={isDisabled}
        onChange={(startingCash) => onChange({ ...settings, startingCash })}
      />
      <Choice
        label={text.settings.turnTimer}
        value={settings.turnSeconds}
        options={(isExpress ? ([20, 45, 60] as const) : ([0, 45, 90, 120, 180] as const)).map(
          (value) => ({
            value,
            label: value === 0 ? text.settings.off : text.settings.seconds(value),
          }),
        )}
        isDisabled={isDisabled}
        onChange={(turnSeconds) => onChange({ ...settings, turnSeconds })}
      />
      <Toggle
        label={text.settings.auctions}
        isOn={settings.auctions}
        isDisabled={isDisabled}
        onChange={(auctions) => onChange({ ...settings, auctions })}
      />
      <Toggle
        label={text.settings.restStopPot}
        isOn={settings.restStopPot}
        isDisabled={isDisabled}
        onChange={(restStopPot) => onChange({ ...settings, restStopPot })}
      />
      <Toggle
        label={text.settings.doubleStart}
        isOn={settings.doubleStart}
        isDisabled={isDisabled}
        onChange={(doubleStart) => onChange({ ...settings, doubleStart })}
      />
      <Toggle
        label={text.settings.manualTolls}
        isOn={settings.manualTolls}
        isDisabled={isDisabled}
        onChange={(manualTolls) => onChange({ ...settings, manualTolls })}
      />
    </div>
  );
};
