import type { ReactNode } from "react";

export const Stat = ({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) => (
  <div className="rounded-lg bg-verge px-1 pt-2 pb-1.5 text-center text-xs font-semibold text-gravel">
    <dt>{label}</dt>
    <dd className="pt-0.5 text-base font-extrabold text-ink">{children}</dd>
  </div>
);
