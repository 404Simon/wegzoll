import { type SubmitEvent, useId, useState } from "react";
import { useText } from "~/i18n/index.ts";
import { textField } from "~/lib/forms.ts";
import { type AuthProblem, register, signIn } from "~/session/session.ts";
import { Button } from "./ui/button.tsx";

const Field = ({
  label,
  hint,
  ...input
}: {
  readonly label: string;
  readonly hint?: string | undefined;
  readonly name: string;
  readonly type?: string;
  readonly autoComplete: string;
}) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <input
        id={id}
        required
        aria-describedby={`${id}-hint`}
        autoCapitalize="none"
        spellCheck={false}
        className="mt-1 h-12 w-full rounded-xl bg-verge px-4 pt-0.5 text-lg font-semibold ring-1 ring-ink/20 outline-none focus:ring-3 focus:ring-highway"
        {...input}
      />
      <p id={`${id}-hint`} className="pt-1 text-xs font-medium text-gravel empty:hidden">
        {hint}
      </p>
    </div>
  );
};

export const AuthForm = () => {
  const text = useText();
  const [isNew, setIsNew] = useState(true);
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const credentials = {
      username: textField(event.currentTarget, "username").trim(),
      password: textField(event.currentTarget, "password"),
    };
    setIsBusy(true);
    setProblem((await (isNew ? register : signIn)(credentials)) ?? null);
    setIsBusy(false);
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="grid gap-3">
      <Field
        label={text.auth.username}
        name="username"
        autoComplete="username"
        hint={isNew ? text.auth.usernameHint : undefined}
      />
      <Field
        label={text.auth.password}
        name="password"
        type="password"
        autoComplete={isNew ? "new-password" : "current-password"}
        hint={isNew ? text.auth.passwordHint : undefined}
      />
      {problem && (
        <p
          role="alert"
          className="rounded-lg bg-halt px-3 pt-2 pb-1.5 text-sm font-bold text-white"
        >
          {text.auth.errors[problem]}
        </p>
      )}
      <Button type="submit" disabled={isBusy} className="mt-1">
        {isNew ? text.auth.register : text.auth.signIn}
      </Button>
      <button
        type="button"
        onClick={() => {
          setIsNew(!isNew);
          setProblem(null);
        }}
        className="min-h-9 text-sm font-semibold text-highway underline-offset-4 hover:underline"
      >
        {isNew ? text.auth.toSignIn : text.auth.toRegister}
      </button>
    </form>
  );
};
