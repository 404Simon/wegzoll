import type { Incident } from "@wegzoll/contracts";

export type IncidentEffect =
  | { readonly kind: "chai" }
  | { readonly kind: "cash"; readonly amount: number }
  | { readonly kind: "halfToll"; readonly refund: number }
  | { readonly kind: "freeToll" }
  | { readonly kind: "rollAgain" }
  | { readonly kind: "sitOut" };

export const INCIDENTS: Record<Incident, IncidentEffect> = {
  chai: { kind: "chai" },
  baklava: { kind: "rollAgain" },
  falafel: { kind: "halfToll", refund: 30 },
  frog: { kind: "cash", amount: -20 },
  gladiator: { kind: "cash", amount: -30 },
  diamond: { kind: "cash", amount: 80 },
  saxophone: { kind: "cash", amount: 40 },
  garden: { kind: "cash", amount: -40 },
  bicycle: { kind: "cash", amount: -25 },
  windmill: { kind: "rollAgain" },
  punt: { kind: "sitOut" },
  fog: { kind: "freeToll" },
  stationmaster: { kind: "freeToll" },
  ovation: { kind: "cash", amount: 50 },
  lullaby: { kind: "sitOut" },
  backgammon: { kind: "cash", amount: 40 },
  voucher: { kind: "cash", amount: 1 },
  beer: { kind: "sitOut" },
  sausages: { kind: "rollAgain" },
  platform: { kind: "sitOut" },
  wine: { kind: "cash", amount: -40 },
  treasure: { kind: "cash", amount: 100 },
  charging: { kind: "cash", amount: 30 },
  lift: { kind: "halfToll", refund: 30 },
  balloon: { kind: "rollAgain" },
  steamTrain: { kind: "rollAgain" },
  drawbridge: { kind: "sitOut" },
  tea: { kind: "freeToll" },
  aurora: { kind: "cash", amount: 50 },
  umbrella: { kind: "cash", amount: -20 },
};

interface IncidentSpot {
  readonly odds: number;
  readonly incidents: ReadonlyArray<Incident>;
}

const snackBar: IncidentSpot = { odds: 2, incidents: ["chai", "baklava", "falafel"] };
const sight = (incident: Incident): IncidentSpot => ({ odds: 8, incidents: [incident] });

export const INCIDENT_SPOTS: Readonly<Partial<Record<number, IncidentSpot>>> = {
  1: sight("frog"),
  3: sight("gladiator"),
  5: sight("diamond"),
  6: sight("saxophone"),
  8: sight("garden"),
  9: sight("bicycle"),
  11: snackBar,
  12: sight("windmill"),
  13: sight("punt"),
  14: sight("fog"),
  15: sight("stationmaster"),
  16: sight("ovation"),
  18: sight("lullaby"),
  19: sight("backgammon"),
  20: sight("voucher"),
  21: snackBar,
  23: sight("beer"),
  24: sight("sausages"),
  25: sight("platform"),
  26: sight("wine"),
  27: sight("treasure"),
  28: sight("charging"),
  29: sight("lift"),
  31: sight("balloon"),
  32: sight("steamTrain"),
  34: sight("drawbridge"),
  35: sight("tea"),
  37: sight("aurora"),
  39: sight("umbrella"),
};
