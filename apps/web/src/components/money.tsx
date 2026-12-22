import { useEffect, useRef, useState } from "react";
import { formatMoney } from "~/lib/money.ts";

const COUNT_MS = 550;

export const Coin = ({ className = "size-[0.8em]" }: { readonly className?: string }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className={`inline-block shrink-0 ${className}`}>
    <circle cx="10" cy="10" r="9.2" fill="#f0b81f" stroke="#a8780a" strokeWidth="1.6" />
    <path d="M7.300 15.200 9 4.800h2l1.700 10.400z" fill="#a8780a" />
  </svg>
);

export const Money = ({
  amount,
  className = "",
}: {
  readonly amount: number;
  readonly className?: string;
}) => (
  <span className={`inline-flex items-center gap-[0.28em] whitespace-nowrap ${className}`}>
    <Coin className="-mt-[0.18em] size-[0.8em]" />
    {formatMoney(amount)}
  </span>
);

export const CountingMoney = ({
  amount,
  className = "",
}: {
  readonly amount: number;
  readonly className?: string;
}) => {
  const [shown, setShown] = useState(amount);
  const from = useRef(amount);
  useEffect(() => {
    const start = performance.now();
    const origin = from.current;
    let frame = requestAnimationFrame(function step(now) {
      const progress = Math.min(1, (now - start) / COUNT_MS);
      from.current = Math.round(origin + (amount - origin) * (1 - (1 - progress) ** 3));
      setShown(from.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [amount]);
  return <Money amount={shown} className={className} />;
};
