import { type MatchSummary, MatchCode } from "@wegzoll/contracts";
import { Link, useNavigate } from "@tanstack/react-router";
import { Result, Schema } from "effect";
import { ArrowUpRight, Plus } from "lucide-react";
import { type SubmitEvent, useEffect, useState } from "react";
import { useText } from "~/i18n/index.ts";
import { call } from "~/lib/api.ts";
import { textField } from "~/lib/forms.ts";
import { notify } from "~/lib/notice.ts";
import { usePreferences } from "~/lib/preferences.ts";
import { ScanButton } from "../scan-button.tsx";
import { DEFAULT_SETTINGS, ModePicker } from "../settings-form.tsx";
import { Button } from "../ui/button.tsx";
import { VehiclePortrait } from "../vehicle.tsx";

const isMatchCode = Schema.is(MatchCode);

const useMatches = (): ReadonlyArray<MatchSummary> | null => {
  const [matches, setMatches] = useState<ReadonlyArray<MatchSummary> | null>(null);
  useEffect(() => {
    let isGone = false;
    const load = async () => {
      const reply = await call((api) => api.ListMatches());
      if (isGone) return;
      if (Result.isSuccess(reply)) setMatches(reply.success);
      else notify(reply.failure);
    };
    void load();
    return () => {
      isGone = true;
    };
  }, []);
  return matches;
};

const MatchRow = ({ match }: { readonly match: MatchSummary }) => {
  const text = useText();
  const language = usePreferences((state) => state.language);
  const winner = match.seats.find((seat) => seat.id === match.winner);
  const date = new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(match.updatedAt);
  return (
    <li>
      <Link
        to="/m/$code"
        params={{ code: match.code }}
        className="road-sign group flex items-center gap-3 px-5 pt-4 pb-3.5 transition hover:brightness-110"
      >
        <span className="min-w-0 grow">
          <span className="flex items-baseline gap-2 leading-tight">
            <span className="text-xl font-extrabold">{text.modes[match.settings.mode].name}</span>
            <span className="text-sm font-semibold text-white/80">
              {winner ? text.home.wonBy(winner.name) : text.home.status[match.status]}
              {match.round > 0 && !winner && `, ${text.home.round(match.round)}`}
            </span>
          </span>
          <span className="block truncate pt-0.5 text-sm font-medium text-white/80">
            {match.seats.map((seat) => seat.name).join(", ")} · {date}
          </span>
        </span>
        <span className="hidden shrink-0 -space-x-5 sm:flex">
          {match.seats.slice(0, 4).map((seat) => (
            <VehiclePortrait key={seat.id} vehicle={seat.vehicle} className="size-12" />
          ))}
        </span>
        <ArrowUpRight
          className="size-8 shrink-0 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          strokeWidth={3}
        />
      </Link>
    </li>
  );
};

const JoinByCode = () => {
  const text = useText();
  const navigate = useNavigate();
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = textField(event.currentTarget, "code").trim().toUpperCase();
    if (isMatchCode(code)) void navigate({ to: "/m/$code", params: { code } });
    else notify("match-not-found");
  };
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        name="code"
        required
        aria-label={text.home.joinByCode}
        placeholder={text.home.joinByCode}
        autoComplete="off"
        maxLength={8}
        className="h-12 min-w-0 grow rounded-xl bg-verge px-4 pt-0.5 font-bold uppercase ring-1 ring-ink/20 outline-none placeholder:font-medium placeholder:normal-case focus:ring-3 focus:ring-highway"
      />
      <Button type="submit" tone="secondary">
        {text.home.join}
      </Button>
    </form>
  );
};

export const Matches = () => {
  const text = useText();
  const navigate = useNavigate();
  const matches = useMatches();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isCreating, setIsCreating] = useState(false);

  const create = async () => {
    setIsCreating(true);
    const reply = await call((api) => api.CreateMatch({ settings }));
    setIsCreating(false);
    if (Result.isSuccess(reply)) {
      await navigate({ to: "/m/$code", params: { code: reply.success } });
    } else notify(reply.failure);
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <section className="grid grid-cols-1 gap-3">
        <h2 className="text-xl font-extrabold">{text.home.newMatch}</h2>
        <ModePicker settings={settings} onChange={setSettings} />
        <Button disabled={isCreating} onClick={() => void create()}>
          <Plus className="-mt-0.5 size-5" strokeWidth={3} />
          {text.home.create}
        </Button>
        <JoinByCode />
        <ScanButton />
      </section>
      <section className="grid grid-cols-1 gap-3">
        <h2 className="text-xl font-extrabold">{text.home.yourMatches}</h2>
        {matches?.length === 0 && <p className="text-gravel">{text.home.noMatches}</p>}
        <ul className="grid grid-cols-1 gap-2">
          {matches?.map((match) => (
            <MatchRow key={match.code} match={match} />
          ))}
        </ul>
      </section>
    </div>
  );
};
