export const FRAME_RATES = { min: 20, max: 120, step: 10, standard: 60 } as const;

const EARLY_MS = 2;

export const parseFrameRate = (stored: string | null): number => {
  const frameRate = Number(stored);
  return frameRate >= FRAME_RATES.min && frameRate <= FRAME_RATES.max
    ? frameRate
    : FRAME_RATES.standard;
};

export class FramePacer {
  #frameRate: number = FRAME_RATES.standard;
  #dueAt = 0;

  setFrameRate(frameRate: number): void {
    this.#frameRate = frameRate;
  }

  isDue(time: number): boolean {
    if (time < this.#dueAt - EARLY_MS) return false;
    this.#dueAt = Math.max(this.#dueAt + 1000 / this.#frameRate, time);
    return true;
  }
}
