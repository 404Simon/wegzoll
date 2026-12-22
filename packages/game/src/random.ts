import type { Context } from "./draft.ts";

const step = (seed: number): readonly [value: number, next: number] => {
  const next = (seed + 0x6d2b79f5) | 0;
  let mixed = Math.imul(next ^ (next >>> 15), 1 | next);
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
  return [((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32, next];
};

export const shuffle = <T>(
  items: ReadonlyArray<T>,
  seed: number,
): readonly [ReadonlyArray<T>, number] => {
  const pool = [...items];
  const shuffled: Array<T> = [];
  let state = seed;
  while (pool.length > 0) {
    const [value, next] = step(state);
    state = next;
    shuffled.push(...pool.splice(Math.floor(value * pool.length), 1));
  }
  return [shuffled, state];
};

export const randomInt = (ctx: Context, below: number): number => {
  const { secrets } = ctx.game;
  if (!secrets) throw new Error("A redacted game cannot be played");
  const [value, next] = step(secrets.rng);
  secrets.rng = next;
  return Math.floor(value * below);
};

export const pick = <T>(ctx: Context, items: readonly [T, ...Array<T>]): T =>
  items[randomInt(ctx, items.length)] ?? items[0];

export const rollDie = (ctx: Context): number => randomInt(ctx, 6) + 1;
