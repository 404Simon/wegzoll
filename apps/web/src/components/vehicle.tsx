import type { Vehicle } from "@wegzoll/contracts";
import type { ReactNode } from "react";
import { VEHICLE_COLORS } from "~/lib/palette.ts";

const COUNTRY_CODES: Readonly<Record<Vehicle, string>> = {
  scooter: "I",
  bakfiets: "NL",
  roadster: "D",
  taxi: "SYR",
  tractor: "D",
  van: "F",
  cab: "GB",
  camper: "N",
};

export const VehiclePortrait = ({
  vehicle,
  className = "size-14",
}: {
  readonly vehicle: Vehicle;
  readonly className?: string;
}) => (
  <img
    src={`/portraits/vehicles/${vehicle}.webp`}
    alt=""
    draggable={false}
    className={`shrink-0 object-contain ${className}`}
  />
);

interface NumberPlateProps {
  readonly vehicle: Vehicle;
  readonly name: string;
  readonly isActive?: boolean;
  readonly isFaded?: boolean;
  readonly detail?: ReactNode;
  readonly children?: ReactNode;
}

export const NumberPlate = ({
  vehicle,
  name,
  isActive = false,
  isFaded = false,
  detail,
  children,
}: NumberPlateProps) => (
  <div
    className={`number-plate flex h-14 w-full items-stretch overflow-hidden transition ${isFaded ? "opacity-55 grayscale" : ""} ${isActive ? "animate-pulse-ring" : ""}`}
  >
    <span className="flex w-8 shrink-0 flex-col items-center justify-end bg-highway pb-1 text-[11px] leading-none font-extrabold text-white">
      <span className="mb-auto h-2.5 w-full" style={{ backgroundColor: VEHICLE_COLORS[vehicle] }} />
      {COUNTRY_CODES[vehicle]}
    </span>
    <VehiclePortrait vehicle={vehicle} className="-mr-1 h-full w-14 scale-110" />
    <span className="flex min-w-0 grow flex-col justify-center px-1.5 leading-none">
      <span className="truncate pt-1 text-[17px] font-extrabold tracking-wide">{name}</span>
      {detail && (
        <span className="truncate pt-0.5 text-xs font-semibold text-gravel">{detail}</span>
      )}
    </span>
    {children && <span className="flex shrink-0 items-center gap-1.5 pr-3">{children}</span>}
  </div>
);
