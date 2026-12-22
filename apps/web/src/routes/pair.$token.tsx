import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AuthForm } from "~/components/auth-form.tsx";
import { SidePage } from "~/components/side-page.tsx";
import { Wordmark } from "~/components/wordmark.tsx";
import { useText } from "~/i18n/index.ts";
import { type AuthProblem, pairDevice, useSession } from "~/session/session.ts";

const attempts = new Map<string, Promise<AuthProblem | undefined>>();

const pairOnce = (token: string): Promise<AuthProblem | undefined> => {
  const attempt = attempts.get(token) ?? pairDevice(token);
  attempts.set(token, attempt);
  return attempt;
};

const Pair = () => {
  const { token } = Route.useParams();
  const { match } = Route.useSearch();
  const navigate = useNavigate();
  const text = useText();
  const user = useSession((state) => state.user);
  const [problem, setProblem] = useState<AuthProblem | null>(null);

  useEffect(() => {
    void pairOnce(token).then((failure) => setProblem(failure ?? null));
  }, [token]);

  useEffect(() => {
    if (!user) return;
    void navigate(
      match
        ? { to: "/m/$code", params: { code: match }, replace: true }
        : { to: "/", replace: true },
    );
  }, [user, match, navigate]);

  return (
    <SidePage>
      <Wordmark className="text-3xl" />
      <p className="py-5 text-xl font-bold">
        {problem ? text.auth.errors[problem] : text.phone.pairing}
      </p>
      {problem && <AuthForm />}
    </SidePage>
  );
};

export const Route = createFileRoute("/pair/$token")({
  component: Pair,
  validateSearch: (search): { match?: string } =>
    typeof search["match"] === "string" ? { match: search["match"] } : {},
});
