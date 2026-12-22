import { useNavigate } from "@tanstack/react-router";
import { Result } from "effect";
import { useText } from "~/i18n/index.ts";
import { call } from "~/lib/api.ts";
import { report, useView } from "~/match/store.ts";

export const LeaveButton = ({ className = "" }: { readonly className?: string }) => {
  const { code } = useView();
  const text = useText();
  const navigate = useNavigate();
  const leave = async () => {
    const reply = await call((api) => api.LeaveMatch({ code }));
    if (Result.isSuccess(reply)) await navigate({ to: "/" });
    else report(reply.failure);
  };
  return (
    <button
      type="button"
      onClick={() => void leave()}
      className={`min-h-9 font-bold underline underline-offset-4 ${className}`}
    >
      {text.home.leave}
    </button>
  );
};
