import { Link } from "@tanstack/react-router";
import {
  CircleHelp,
  type LucideIcon,
  MonitorUp,
  Pause,
  Smartphone,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useState } from "react";
import { useText } from "~/i18n/index.ts";
import { usePreferences } from "~/lib/preferences.ts";
import { headlineText } from "~/match/names.ts";
import { command, useGame, useView } from "~/match/store.ts";
import { MatchClock } from "../countdown.tsx";
import { Money } from "../money.tsx";
import { PhoneDialog } from "../phone-dialog.tsx";
import { RulesDialog } from "../rules-dialog.tsx";
import { Wordmark } from "../wordmark.tsx";

const Tool = ({
  icon: Icon,
  label,
  isOn,
  onClick,
}: {
  readonly icon: LucideIcon;
  readonly label: string;
  readonly isOn?: boolean;
  readonly onClick: () => void;
}) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    aria-pressed={isOn}
    onClick={onClick}
    className="grid size-11 place-items-center rounded-xl text-ink transition hover:bg-verge aria-pressed:bg-town"
  >
    <Icon className="size-5.5" strokeWidth={2.3} />
  </button>
);

export const MatchTools = ({ isCompact }: { readonly isCompact: boolean }) => {
  const { code, me, status } = useView();
  const { isMuted, toggleMuted, isSharedScreen, toggleSharedScreen } = usePreferences();
  const text = useText();
  const [open, setOpen] = useState<"phone" | "rules" | null>(null);
  return (
    <div className="flex rounded-2xl bg-paper p-1 shadow-card">
      {me && !isCompact && (
        <>
          <Tool icon={Smartphone} label={text.phone.title} onClick={() => setOpen("phone")} />
          <Tool
            icon={MonitorUp}
            label={`${text.game.sharedScreen}. ${text.game.sharedScreenHint}`}
            isOn={isSharedScreen}
            onClick={toggleSharedScreen}
          />
        </>
      )}
      <Tool
        icon={isMuted ? VolumeX : Volume2}
        label={text.game.sound}
        isOn={!isMuted}
        onClick={toggleMuted}
      />
      <Tool icon={CircleHelp} label={text.game.rules} onClick={() => setOpen("rules")} />
      {me && status === "running" && (
        <Tool
          icon={Pause}
          label={text.game.pause}
          onClick={() => void command({ _tag: "Pause" })}
        />
      )}
      <PhoneDialog code={code} isOpen={open === "phone"} onClose={() => setOpen(null)} />
      <RulesDialog isOpen={open === "rules"} onClose={() => setOpen(null)} />
    </div>
  );
};

export const RoundSign = () => {
  const game = useGame();
  const text = useText();
  const headline = game.headline && headlineText(text, game.headline);
  return (
    <div className="flex items-stretch gap-2">
      <Link to="/" className="flex items-center" aria-label={text.game.backHome}>
        <Wordmark className="text-xl" />
      </Link>
      <div className="road-sign flex min-h-12 items-center gap-4 rounded-2xl px-5 pt-1 font-extrabold whitespace-nowrap">
        <span>{game.finalRound ? text.game.finalRound : text.game.round(game.round)}</span>
        {game.endsAt !== null && !game.finalRound && <MatchClock endsAt={game.endsAt} />}
        {game.tollFactor > 1 && (
          <span className="rounded-md bg-town px-2 pt-1 pb-0.5 text-sm text-ink">
            {text.game.tollFactor(game.tollFactor)}
          </span>
        )}
        {game.settings.restStopPot && game.pot > 0 && (
          <span className="flex items-center gap-1.5 text-sm" title={text.game.pot}>
            P <Money amount={game.pot} />
          </span>
        )}
      </div>
      {headline && (
        <div className="hidden min-h-12 items-center rounded-2xl bg-paper px-4 shadow-card lg:flex">
          <p className="pt-0.5 text-sm leading-tight font-medium text-gravel">
            <strong className="block font-extrabold text-ink">{headline.title}</strong>
            {headline.text}
          </p>
        </div>
      )}
    </div>
  );
};
