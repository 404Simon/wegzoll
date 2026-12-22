import { Link } from "@tanstack/react-router";
import { useText } from "~/i18n/index.ts";
import { command, useView } from "~/match/store.ts";
import { Button } from "../ui/button.tsx";
import { VehiclePortrait } from "../vehicle.tsx";
import { LeaveButton } from "./leave-button.tsx";

export const PauseScreen = () => {
  const { me, seats } = useView();
  const text = useText();
  return (
    <div className="fixed inset-0 z-30 grid place-items-center bg-ink/55 p-4">
      <div className="road-sign grid w-full max-w-md animate-rise justify-items-center gap-4 p-8 text-center">
        <div className="flex flex-wrap justify-center -space-x-3">
          {seats.map((seat) => (
            <VehiclePortrait key={seat.id} vehicle={seat.vehicle} className="size-16" />
          ))}
        </div>
        <h2 className="text-3xl leading-none font-extrabold">{text.game.paused}</h2>
        <p className="text-lg leading-snug font-medium text-white/85">{text.game.pausedText}</p>
        {me && (
          <Button size="large" className="w-full" onClick={() => void command({ _tag: "Resume" })}>
            {text.game.resume}
          </Button>
        )}
        <div className="flex flex-wrap items-center justify-center gap-x-6">
          <Link to="/" className="font-bold underline underline-offset-4">
            {text.game.backHome}
          </Link>
          {me && <LeaveButton />}
        </div>
      </div>
    </div>
  );
};
