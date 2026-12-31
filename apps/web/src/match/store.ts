import type {
  Action,
  Command,
  Game,
  GameEvent,
  MatchCode,
  MatchUpdate,
  MatchView,
  Player,
} from "@wegzoll/contracts";
import { Result } from "effect";
import { create } from "zustand";
import { type Problem, sendCommand, watchMatch } from "~/lib/api.ts";
import { playEventSound, playTurnChime } from "~/lib/sound.ts";
import { notify } from "~/lib/notice.ts";
import { Playback } from "./playback.ts";

export type Connection = "connecting" | "live" | "lost" | "closed";

export interface LogEntry {
  readonly id: number;
  readonly event: GameEvent;
}

interface MatchState {
  readonly connection: Connection;
  readonly view: MatchView | null;
  readonly game: Game | null;
  readonly isSettled: boolean;
  readonly clockSkew: number;
  readonly log: ReadonlyArray<LogEntry>;
  readonly current: LogEntry | null;
}

export type SceneListener = (event: GameEvent, duration: number, game: Game) => void;

const NO_GAME: Pick<MatchState, "game" | "isSettled" | "log" | "current"> = {
  game: null,
  isSettled: true,
  log: [],
  current: null,
};

const EMPTY: MatchState = {
  ...NO_GAME,
  connection: "connecting",
  view: null,
  clockSkew: 0,
};

const LOG_LENGTH = 40;

export const useMatch = create<MatchState>()(() => EMPTY);

const sceneListeners = new Set<SceneListener>();
let nextEntry = 1;

export const onSceneEvent = (listener: SceneListener): (() => void) => {
  sceneListeners.add(listener);
  return () => sceneListeners.delete(listener);
};

const announceTurn = (before: Game | null, after: Game, me: string | null): void => {
  const isMine = after.turn.player === me && after.phase._tag !== "Over";
  if (isMine && before?.turn.player !== me && before !== null) playTurnChime();
};

const createPlayback = (): Playback =>
  new Playback({
    onEvent: (event, duration, game) => {
      const entry = { id: nextEntry, event };
      nextEntry += 1;
      useMatch.setState(({ log }) => ({
        current: entry,
        isSettled: false,
        log: [entry, ...log].slice(0, LOG_LENGTH),
      }));
      playEventSound(event, duration);
      for (const listener of sceneListeners) listener(event, duration, game);
    },
    onGame: (game, isSettled) => {
      const { game: before, view, current } = useMatch.getState();
      announceTurn(before, game, view?.me ?? null);
      useMatch.setState({ game, isSettled, current: isSettled ? null : current });
    },
  });

export const openMatch = (code: MatchCode): (() => void) => {
  useMatch.setState(EMPTY);
  let playback = createPlayback();
  const receive = ({ view, events, serverNow }: MatchUpdate) => {
    useMatch.setState({ view, connection: "live", clockSkew: serverNow - Date.now() });
    if (view.game) {
      playback.push(view.game, events);
      return;
    }
    playback.stop();
    playback = createPlayback();
    useMatch.setState(NO_GAME);
  };
  const stopWatching = watchMatch(code, {
    onUpdate: receive,
    onLost: () => useMatch.setState({ connection: "lost" }),
    onClosed: () => useMatch.setState({ connection: "closed" }),
  });
  return () => {
    stopWatching();
    playback.stop();
  };
};

export const command = async (input: Command): Promise<boolean> => {
  const { view } = useMatch.getState();
  if (!view) return false;
  const reply = await sendCommand(view.code, input);
  if (Result.isSuccess(reply)) return true;
  report(reply.failure);
  return false;
};

export const report = (problem: Problem): void => notify(problem);

export const act = (action: Action): Promise<boolean> => command({ _tag: "Act", action });

export const useMe = (): Player | undefined =>
  useMatch(({ game, view }) => game?.players.find((player) => player.id === view?.me));

export const useGame = (): Game => {
  const game = useMatch((state) => state.game);
  if (!game) throw new Error("There is no running game");
  return game;
};

export const useView = (): MatchView => {
  const view = useMatch((state) => state.view);
  if (!view) throw new Error("There is no open match");
  return view;
};
