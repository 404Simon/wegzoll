import { useId } from "react";
import { formatMoney } from "~/lib/money.ts";

interface AmountInputProps {
  readonly label: string;
  readonly value: number;
  readonly max: number;
  readonly step?: number;
  readonly onChange: (value: number) => void;
}

export const AmountInput = ({ label, value, max, step = 10, onChange }: AmountInputProps) => {
  const id = useId();
  const change = (next: number) => onChange(Math.min(max, Math.max(0, next)));
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`−${step}`}
          onClick={() => change(value - step)}
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-verge pt-0.5 text-2xl font-extrabold hover:bg-kerb"
        >
          −
        </button>
        <output className="grow pt-1 text-center text-3xl font-extrabold">
          {formatMoney(value)}
        </output>
        <button
          type="button"
          aria-label={`+${step}`}
          onClick={() => change(value + step)}
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-verge pt-0.5 text-2xl font-extrabold hover:bg-kerb"
        >
          +
        </button>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={Math.max(0, max)}
        step={step}
        value={value}
        onChange={(event) => change(event.currentTarget.valueAsNumber)}
        className="mt-3 h-8 w-full accent-highway"
      />
    </div>
  );
};
