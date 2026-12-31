import type { ComponentProps, ReactNode } from "react";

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
  small: "min-h-9 gap-2 rounded-lg px-3 pt-0.5 text-sm",
  medium: "min-h-12 gap-2 rounded-xl px-5 pt-0.5 text-base",
  large: "min-h-16 gap-2 rounded-2xl px-7 pt-0.5 text-xl",
  stacked: "min-h-14 flex-col rounded-xl px-4 pt-3 pb-2 text-lg",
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
    className={`inline-flex items-center justify-center leading-tight font-bold transition select-none disabled:pointer-events-none disabled:opacity-40 ${TONES[tone]} ${SIZES[size]} ${className}`}
    {...props}
  />
);

export const ConsequenceButton = ({
  consequence,
  children,
  ...props
}: ButtonProps & { readonly consequence: ReactNode }) => (
  <Button size="stacked" {...props}>
    <span className="inline-flex items-center gap-2">{children}</span>
    <span className="text-[13px] leading-snug font-semibold text-balance opacity-80 empty:hidden">
      {consequence}
    </span>
  </Button>
);
