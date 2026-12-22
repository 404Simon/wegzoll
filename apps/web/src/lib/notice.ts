import { create } from "zustand";
import type { Problem } from "./api.ts";

const NOTICE_MS = 3500;

interface Notice {
  readonly id: number;
  readonly problem: Problem;
}

export const useNotice = create<{ readonly notice: Notice | null }>()(() => ({ notice: null }));

let nextId = 1;

export const notify = (problem: Problem): void => {
  const id = nextId;
  nextId += 1;
  useNotice.setState({ notice: { id, problem } });
  setTimeout(() => {
    if (useNotice.getState().notice?.id === id) useNotice.setState({ notice: null });
  }, NOTICE_MS);
};
