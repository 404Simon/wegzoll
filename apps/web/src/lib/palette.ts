import type { Region, Vehicle } from "@wegzoll/contracts";

export const VEHICLE_COLORS: Readonly<Record<Vehicle, string>> = {
  scooter: "#e5403a",
  bakfiets: "#f07f1e",
  roadster: "#8a4fd0",
  taxi: "#f5c211",
  tractor: "#3a9d4c",
  van: "#3a86dc",
  cab: "#343a43",
  camper: "#20b2a3",
};

export const REGION_COLORS: Readonly<Record<Region, string>> = {
  rome: "#9a5a3a",
  benelux: "#7fc8ea",
  swabia: "#d84a93",
  syria: "#f0862a",
  bavaria: "#d8362f",
  france: "#f1c71d",
  uk: "#1f9355",
  norway: "#2456a8",
};
