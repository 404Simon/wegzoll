import { MatchCode } from "@wegzoll/contracts";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Schema } from "effect";
import { type ReactNode, useEffect, useState } from "react";
import { DeedDialog } from "~/components/game/deed.tsx";
import { PlayerDialog } from "~/components/game/player-dialog.tsx";
import { hideDeed, hidePlayer } from "~/components/game/selection.ts";
import { Spotlight } from "~/components/game/spotlight.tsx";
import { BoardView } from "~/components/match/board-view.tsx";
import { Controller } from "~/components/match/controller.tsx";
import { JoinGate } from "~/components/match/join-gate.tsx";
import { Lobby } from "~/components/match/lobby.tsx";
import { PauseScreen } from "~/components/match/pause-screen.tsx";
import { SidePage } from "~/components/side-page.tsx";
import { Wordmark } from "~/components/wordmark.tsx";
import { useText } from "~/i18n/index.ts";
import { useIsCompact } from "~/lib/use-media.ts";
import { useWakeLock } from "~/lib/use-wake-lock.ts";
import { openMatch, useMatch } from "~/match/store.ts";
import { useSession } from "~/session/session.ts";

const isMatchCode = Schema.is(MatchCode);

const Entrance = ({ children }: { readonly children?: ReactNode }) => (
  <SidePage>
    <Link to="/" className="mb-5 inline-block">
      <Wordmark className="text-3xl" />
    </Link>
    {children}
  </SidePage>
);

const Missing = () => {
  const text = useText();
  return (
    <Entrance>
      <p className="text-xl font-bold">{text.game.missing}</p>
      <Link to="/" className="mt-3 inline-block font-bold text-highway underline">
        {text.game.backHome}
      </Link>
    </Entrance>
  );
};

const Table = () => {
  const isCompact = useIsCompact();
  const status = useMatch((state) => state.view?.status);
  useWakeLock();
  useEffect(
    () => () => {
      hideDeed();
      hidePlayer();
    },
    [],
  );
  return (
    <>
      {isCompact ? <Controller /> : <BoardView />}
      <Spotlight />
      <PlayerDialog />
      <DeedDialog />
      {status === "paused" && <PauseScreen />}
    </>
  );
};

const LostConnection = () => {
  const text = useText();
  return (
    <p
      role="alert"
      className="fixed inset-x-0 bottom-20 z-60 mx-auto w-fit rounded-xl bg-ink px-5 pt-3 pb-2 font-bold text-white shadow-xl"
    >
      {text.game.lost}
    </p>
  );
};

const Match = ({ code }: { readonly code: MatchCode }) => {
  const connection = useMatch((state) => state.connection);
  const view = useMatch((state) => state.view);
  const hasGame = useMatch((state) => state.game !== null);
  const [isWatching, setIsWatching] = useState(false);
  useEffect(() => openMatch(code), [code]);

  const content = () => {
    if (connection === "closed") return <Missing />;
    if (!view) return <Entrance />;
    if (!view.me && !isWatching) {
      return (
        <Entrance>
          <JoinGate onWatch={() => setIsWatching(true)} />
        </Entrance>
      );
    }
    if (hasGame) return <Table />;
    return <Entrance>{view.status === "lobby" && <Lobby />}</Entrance>;
  };
  return (
    <>
      {content()}
      {connection === "lost" && <LostConnection />}
    </>
  );
};

const MatchPage = () => {
  const { code } = Route.useParams();
  const { status, user } = useSession();
  const upperCode = code.toUpperCase();
  if (status === "loading") return <Entrance />;
  return isMatchCode(upperCode) ? (
    <Match key={user?.id ?? "guest"} code={upperCode} />
  ) : (
    <Missing />
  );
};

export const Route = createFileRoute("/m/$code")({ component: MatchPage });
