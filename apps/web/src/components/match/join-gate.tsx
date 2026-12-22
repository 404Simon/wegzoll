import { Result } from "effect";
import { useText } from "~/i18n/index.ts";
import { call } from "~/lib/api.ts";
import { report, useView } from "~/match/store.ts";
import { useSession } from "~/session/session.ts";
import { AuthForm } from "../auth-form.tsx";
import { Button } from "../ui/button.tsx";
import { VehiclePortrait } from "../vehicle.tsx";

const MAX_SEATS = 8;

export const JoinGate = ({ onWatch }: { readonly onWatch: () => void }) => {
  const { code, seats, status, settings } = useView();
  const user = useSession((state) => state.user);
  const text = useText();
  const host = seats.find((seat) => seat.host)?.name ?? "";
  const hasStarted = status !== "lobby";
  const isFull = seats.length >= MAX_SEATS;
  const canJoin = !hasStarted && !isFull;

  const join = async () => {
    const reply = await call((api) => api.JoinMatch({ code }));
    if (Result.isFailure(reply)) report(reply.failure);
  };

  return (
    <div className="grid gap-5">
      <header className="road-sign p-6">
        <h1 className="text-3xl leading-tight font-extrabold text-balance">
          {text.join.title(host)}
        </h1>
        <p className="pt-1 font-semibold text-white/85">
          {text.modes[settings.mode].name}: {text.modes[settings.mode].text}
        </p>
        <div className="flex flex-wrap items-center pt-3">
          {seats.map((seat) => (
            <span key={seat.id} className="grid justify-items-center px-1 text-xs font-bold">
              <VehiclePortrait vehicle={seat.vehicle} className="size-16" />
              {seat.name}
            </span>
          ))}
        </div>
      </header>
      {hasStarted && <p className="text-lg font-semibold">{text.join.started}</p>}
      {!hasStarted && isFull && <p className="text-lg font-semibold">{text.join.full}</p>}
      {canJoin &&
        (user ? (
          <Button size="large" onClick={() => void join()}>
            {text.join.join}
          </Button>
        ) : (
          <section>
            <p className="pb-3 text-lg font-semibold">{text.join.signInFirst}</p>
            <AuthForm />
          </section>
        ))}
      <Button tone="quiet" onClick={onWatch}>
        {text.join.watch}
      </Button>
    </div>
  );
};
