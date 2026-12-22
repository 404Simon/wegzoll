import type { Game, GameEvent } from "@wegzoll/contracts";
import { eventDuration } from "@wegzoll/game";
import { patchGame } from "./patch.ts";

interface Batch {
  readonly game: Game;
  readonly events: ReadonlyArray<GameEvent>;
}

export interface PlaybackListener {
  readonly onEvent: (event: GameEvent, duration: number, game: Game) => void;
  readonly onGame: (game: Game, isSettled: boolean) => void;
}

const CATCH_UP_BATCHES = 3;
const HURRY = 0.5;

export class Playback {
  #queue: Array<Batch> = [];
  #shown: Game | undefined;
  #isPlaying = false;
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly listener: PlaybackListener) {}

  push(game: Game, events: ReadonlyArray<GameEvent>): void {
    this.#queue.push({ game, events });
    const isBehind = this.#queue.length > CATCH_UP_BATCHES;
    if (!this.#shown || document.hidden || isBehind) {
      this.#jump(game);
      return;
    }
    if (!this.#isPlaying) this.#playNext();
  }

  stop(): void {
    clearTimeout(this.#timer);
    this.#queue = [];
    this.#isPlaying = false;
  }

  #jump(game: Game): void {
    this.stop();
    this.#show(game, true);
  }

  #show(game: Game, isSettled: boolean): void {
    this.#shown = game;
    this.listener.onGame(game, isSettled);
  }

  #playNext(): void {
    const batch = this.#queue.shift();
    this.#isPlaying = batch !== undefined;
    if (batch) this.#step(batch, 0);
  }

  #step(batch: Batch, index: number): void {
    const event = batch.events[index];
    if (!event || !this.#shown) {
      this.#show(batch.game, this.#queue.length === 0);
      this.#playNext();
      return;
    }
    const duration = eventDuration(event) * (this.#queue.length > 0 ? HURRY : 1);
    this.listener.onEvent(event, duration, this.#shown);
    const finish = () => {
      if (this.#shown) this.#show(patchGame(this.#shown, event), false);
      this.#step(batch, index + 1);
    };
    if (duration === 0) finish();
    else this.#timer = setTimeout(finish, duration);
  }
}
