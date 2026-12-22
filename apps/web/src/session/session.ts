import { AuthFailure, type Credentials, Session, User } from "@wegzoll/contracts";
import * as Schema from "effect/Schema";
import { create } from "zustand";
import { reconnect } from "~/lib/api.ts";

export type AuthProblem = (typeof AuthFailure.Type)["error"] | "offline";

interface SessionState {
  readonly status: "loading" | "ready";
  readonly user: User | null;
  readonly lanHost: string | null;
}

const decodeSession = Schema.decodeUnknownSync(Session);
const decodeUser = Schema.decodeUnknownSync(User);
const decodeFailure = Schema.decodeUnknownSync(AuthFailure);

export const useSession = create<SessionState>()(() => ({
  status: "loading",
  user: null,
  lanHost: null,
}));

export const loadSession = async (): Promise<void> => {
  try {
    const response = await fetch("/api/session");
    useSession.setState({ status: "ready", ...decodeSession(await response.json()) });
  } catch {
    useSession.setState({ status: "ready" });
  }
};

const post = (path: string, body: unknown): Promise<Response> =>
  fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const enter = async (path: string, body: unknown): Promise<AuthProblem | undefined> => {
  try {
    const response = await post(path, body);
    const payload: unknown = await response.json();
    if (!response.ok) return decodeFailure(payload).error;
    const user = decodeUser(payload);
    await reconnect();
    useSession.setState({ user });
    return undefined;
  } catch {
    return "offline";
  }
};

export const signIn = (credentials: Credentials) => enter("/api/login", credentials);
export const register = (credentials: Credentials) => enter("/api/register", credentials);
export const pairDevice = (token: string) => enter("/api/pair", { token });

export const signOut = async (): Promise<void> => {
  await post("/api/logout", {});
  await reconnect();
  useSession.setState({ user: null });
};
