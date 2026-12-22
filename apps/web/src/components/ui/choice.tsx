interface Option<Value> {
  readonly value: Value;
  readonly label: string;
}

interface ChoiceProps<Value> {
  readonly label: string;
  readonly value: Value;
  readonly options: ReadonlyArray<Option<Value>>;
  readonly isDisabled?: boolean;
  readonly onChange: (value: Value) => void;
}

export const Choice = <Value extends string | number>({
  label,
  value,
  options,
  isDisabled = false,
  onChange,
}: ChoiceProps<Value>) => (
  <fieldset disabled={isDisabled} className="flex items-center justify-between gap-3">
    <legend className="float-left text-sm font-semibold">{label}</legend>
    <div className="flex rounded-lg bg-verge p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-8 rounded-md px-2.5 pt-0.5 text-sm font-semibold text-gravel transition aria-pressed:bg-highway aria-pressed:text-white disabled:pointer-events-none"
        >
          {option.label}
        </button>
      ))}
    </div>
  </fieldset>
);

interface ToggleProps {
  readonly label: string;
  readonly isOn: boolean;
  readonly isDisabled?: boolean;
  readonly onChange: (isOn: boolean) => void;
}

export const Toggle = ({ label, isOn, isDisabled = false, onChange }: ToggleProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={isOn}
    disabled={isDisabled}
    onClick={() => onChange(!isOn)}
    className="group flex min-h-9 w-full items-center justify-between gap-3 text-left text-sm font-semibold disabled:pointer-events-none"
  >
    {label}
    <span className="relative h-6 w-11 shrink-0 rounded-full bg-kerb transition group-aria-checked:bg-highway">
      <span className="absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition group-aria-checked:translate-x-5" />
    </span>
  </button>
);
