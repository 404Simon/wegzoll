import type { Group } from "three";
import type { Kit } from "../kit.ts";
import {
  bamberg,
  cigkoeftem,
  colmar,
  eiffel,
  etretat,
  kaiserburg,
  stuttgartStation,
  walchensee,
} from "./bavaria-france.ts";
import {
  amsterdam,
  antwerpStation,
  colosseum,
  coppede,
  dinant,
  giethoorn,
  kinderdijk,
} from "./rome-benelux.ts";
import {
  aleppo,
  bosra,
  hejazStation,
  hohenzollern,
  norias,
  sayniTeam,
  tuebingen,
} from "./swabia-syria.ts";
import { bryggen, glenfinnan, portmeirion, reine, stPancras, towerBridge } from "./uk-norway.ts";

const LANDMARKS: ReadonlyMap<number, () => Kit> = new Map([
  [1, coppede],
  [3, colosseum],
  [5, antwerpStation],
  [6, dinant],
  [8, giethoorn],
  [9, amsterdam],
  [11, sayniTeam],
  [12, kinderdijk],
  [13, tuebingen],
  [14, hohenzollern],
  [15, hejazStation],
  [16, bosra],
  [18, norias],
  [19, aleppo],
  [21, cigkoeftem],
  [23, bamberg],
  [24, kaiserburg],
  [25, stuttgartStation],
  [26, colmar],
  [27, etretat],
  [28, walchensee],
  [29, eiffel],
  [31, portmeirion],
  [32, glenfinnan],
  [34, towerBridge],
  [35, stPancras],
  [37, reine],
  [39, bryggen],
]);

export const landmarkAt = (tile: number): Group | undefined => LANDMARKS.get(tile)?.().build();
