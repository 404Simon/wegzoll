import { useEffect, useState } from "react";
import { useMatch } from "~/match/store.ts";

const useSecondsUntil = (deadline: number | null): number | null => {
  const skew = useMatch((state) => state.clockSkew);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadline === null) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [deadline]);
  return deadline === null ? null : Math.max(0, (deadline - now - skew) / 1000);
};

const RADIUS = 15;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export const Countdown = ({
  deadline,
  total,
}: {
  readonly deadline: number | null;
  readonly total: number;
}) => {
  const seconds = useSecondsUntil(deadline);
  if (seconds === null || seconds > total + 0.5) return null;
  const isUrgent = seconds < 5;
  return (
    <span className="relative grid size-11 shrink-0 place-items-center" role="timer">
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle
          cx="18"
          cy="18"
          r={RADIUS}
          fill="white"
          stroke="var(--color-kerb)"
          strokeWidth="4"
        />
        <circle
          cx="18"
          cy="18"
          r={RADIUS}
          fill="none"
          stroke={isUrgent ? "var(--color-halt)" : "var(--color-highway)"}
          strokeWidth="4"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - Math.min(1, seconds / total))}
        />
      </svg>
      <span className="relative pt-0.5 text-sm font-extrabold text-ink">{Math.ceil(seconds)}</span>
    </span>
  );
};

export const MatchClock = ({ endsAt }: { readonly endsAt: number }) => {
  const seconds = Math.ceil(useSecondsUntil(endsAt) ?? 0);
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return <span role="timer">{clock}</span>;
};
