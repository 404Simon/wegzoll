import type { ComponentProps } from "react";

type Tone = "primary" | "secondary" | "quiet" | "danger";

const TONES: Readonly<Record<Tone, string>> = {
  primary:
    "bg-town text-ink shadow-[inset_0_0_0_3px_var(--color-town),inset_0_0_0_5px_var(--color-ink),0_3px_0_0_var(--color-town-deep)] hover:brightness-105 active:translate-y-0.5",
  secondary:
    "bg-highway text-white shadow-[inset_0_0_0_3px_var(--color-highway),inset_0_0_0_4.5px_white,0_3px_0_0_var(--color-highway-deep)] hover:brightness-110 active:translate-y-0.5",
  quiet: "bg-verge text-ink hover:bg-kerb",
  danger: "bg-halt text-white hover:brightness-110 active:translate-y-0.5",
};

const SIZES = {
  small: "min-h-9 rounded-lg px-3 text-sm",
  medium: "min-h-12 rounded-xl px-5 text-base",
  large: "min-h-16 rounded-2xl px-7 text-xl",
} as const;

export interface ButtonProps extends ComponentProps<"button"> {
  readonly tone?: Tone;
  readonly size?: keyof typeof SIZES;
}

export const Button = ({
  tone = "primary",
  size = "medium",
  className = "",
  type = "button",
  ...props
}: ButtonProps) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-2 pt-0.5 leading-tight font-bold transition select-none disabled:pointer-events-none disabled:opacity-40 ${TONES[tone]} ${SIZES[size]} ${className}`}
    {...props}
  />
);
