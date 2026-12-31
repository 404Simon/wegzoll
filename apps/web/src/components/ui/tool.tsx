import type { LucideIcon } from "lucide-react";

interface ToolProps {
  readonly icon: LucideIcon;
  readonly label: string;
  readonly isOn?: boolean;
  readonly onClick: () => void;
}

export const Tool = ({ icon: Icon, label, isOn, onClick }: ToolProps) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={isOn}
    onClick={onClick}
    className="grid size-11 place-items-center rounded-xl text-ink transition hover:bg-verge aria-pressed:bg-town"
  >
    <Icon className="size-5.5" strokeWidth={2.3} />
  </button>
);
