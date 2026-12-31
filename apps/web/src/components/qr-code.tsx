import { encodeQR } from "qr";
import { useMemo } from "react";

export const QrCode = ({
  value,
  label,
  className = "size-44",
}: {
  readonly value: string;
  readonly label: string;
  readonly className?: string;
}) => {
  const { size, path } = useMemo(() => {
    const code = encodeQR(value, "raw", { ecc: "medium", border: 2 });
    const cells = code.flatMap((row, y) =>
      row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : [])),
    );
    return { size: code.length, path: cells.join("") };
  }, [value]);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className={`rounded-xl bg-white ${className}`}
    >
      <path d={path} fill="var(--color-ink)" />
    </svg>
  );
};
