export type Ease = (progress: number) => number;

export const linear: Ease = (t) => t;
export const easeOut: Ease = (t) => 1 - (1 - t) ** 3;
export const easeInOut: Ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const drivingEase: Ease = (t) => t * t * (3 - 2 * t);
export const springOut: Ease = (t) =>
  t === 0 || t === 1 ? t : 2 ** (-9 * t) * Math.sin((t * 9 - 0.75) * ((2 * Math.PI) / 3)) + 1;

interface Tween {
  readonly startsAt: number;
  readonly duration: number;
  readonly ease: Ease;
  readonly update: (value: number) => void;
  readonly done: (() => void) | undefined;
}

export interface TweenOptions {
  readonly delay?: number;
  readonly ease?: Ease;
  readonly done?: () => void;
}

export class Timeline {
  #now = 0;
  #tweens: Array<Tween> = [];

  get isBusy(): boolean {
    return this.#tweens.length > 0;
  }

  add(duration: number, update: (value: number) => void, options: TweenOptions = {}): void {
    const { delay = 0, ease = easeOut, done } = options;
    this.#tweens.push({ startsAt: this.#now + delay, duration, ease, update, done });
  }

  advance(milliseconds: number): void {
    this.#now += milliseconds;
    const running = this.#tweens;
    this.#tweens = [];
    for (const tween of running) {
      const progress = (this.#now - tween.startsAt) / tween.duration;
      if (progress < 1) {
        if (progress >= 0) tween.update(tween.ease(progress));
        this.#tweens.push(tween);
        continue;
      }
      tween.update(tween.ease(1));
      tween.done?.();
    }
  }
}
