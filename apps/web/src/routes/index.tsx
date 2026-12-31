import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "~/components/auth-form.tsx";
import { Matches } from "~/components/home/matches.tsx";
import { ScanButton } from "~/components/scan-button.tsx";
import { SidePage } from "~/components/side-page.tsx";
import { Wordmark } from "~/components/wordmark.tsx";
import { useText } from "~/i18n/index.ts";
import { signOut, useSession } from "~/session/session.ts";

const Welcome = () => {
  const text = useText();
  return (
    <>
      <h1 className="pt-6 text-[2.6rem] leading-[1.02] font-extrabold tracking-tight text-balance">
        {text.tagline}
      </h1>
      <p className="pt-3 pb-6 text-lg leading-snug text-gravel">{text.intro}</p>
      <AuthForm />
      <ScanButton />
    </>
  );
};

const Home = () => {
  const { status, user } = useSession();
  const text = useText();
  return (
    <SidePage>
      <Wordmark className="text-4xl" />
      {status === "ready" && !user && <Welcome />}
      {user && (
        <>
          <p className="flex items-baseline justify-between gap-4 pt-5 pb-5">
            <span className="truncate text-2xl font-extrabold">{user.username}</span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="min-h-9 shrink-0 text-sm font-semibold text-highway underline-offset-4 hover:underline"
            >
              {text.auth.signOut}
            </button>
          </p>
          <Matches />
        </>
      )}
    </SidePage>
  );
};

export const Route = createFileRoute("/")({ component: Home });
