import { expect, it } from "vite-plus/test";
import { FramePacer, parseFrameRate } from "./frame-rate.ts";

const framesPerSecond = (screen: number, cap: number): number => {
  const pacer = new FramePacer();
  pacer.setFrameRate(cap);
  const seconds = 10;
  const refreshes = Array.from({ length: screen * seconds }, (_, index) => (index * 1000) / screen);
  return refreshes.filter((time) => pacer.isDue(time)).length / seconds;
};

it.each([
  [60, 20],
  [60, 50],
  [60, 60],
  [144, 60],
  [144, 120],
])("caps a %i Hz screen at %i frames per second", (screen, cap) => {
  expect(framesPerSecond(screen, cap)).toBeCloseTo(cap, 0);
});

it("draws every refresh when the screen is slower than the cap", () => {
  expect(framesPerSecond(60, 120)).toBe(60);
});

it("falls back to 60 when nothing usable is stored", () => {
  expect(parseFrameRate("30")).toBe(30);
  expect(parseFrameRate(null)).toBe(60);
  expect(parseFrameRate("fast")).toBe(60);
  expect(parseFrameRate("0")).toBe(60);
});
