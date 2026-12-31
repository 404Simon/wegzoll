import { type SeatView, Vehicle } from "@wegzoll/contracts";
import { Bot, Check, Copy, Share2, Smartphone, Trophy, X } from "lucide-react";
import { useState } from "react";
import { useText } from "~/i18n/index.ts";
import { reachableOrigin } from "~/lib/links.ts";
import { command, useView } from "~/match/store.ts";
import { useSession } from "~/session/session.ts";
import { PhoneDialog } from "../phone-dialog.tsx";
import { QrCode } from "../qr-code.tsx";
import { SettingsForm } from "../settings-form.tsx";
import { Button } from "../ui/button.tsx";
import { NumberPlate, VehiclePortrait } from "../vehicle.tsx";
import { LeaveButton } from "./leave-button.tsx";

const COPIED_MS = 1800;
const MAX_SEATS = Vehicle.literals.length;

const Invite = () => {
  const { code } = useView();
  const text = useText();
  const lanHost = useSession((state) => state.lanHost);
  const [isCopied, setIsCopied] = useState(false);
  const link = `${reachableOrigin(lanHost)}/m/${code}`;
  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), COPIED_MS);
  };
  return (
    <section className="road-sign flex flex-wrap items-center justify-center gap-5 p-6">
      <QrCode value={link} label={text.lobby.invite} className="size-44" />
      <div className="grid min-w-48 grow basis-0 gap-2.5">
        <h2 className="text-2xl leading-none font-extrabold">{text.lobby.invite}</h2>
        <p className="leading-snug font-medium text-white/85">{text.lobby.inviteText}</p>
        <p className="text-2xl leading-none font-extrabold tracking-[0.12em] whitespace-nowrap select-all">
          {code}
        </p>
        <div className="flex gap-2">
          {"clipboard" in navigator && (
            <Button size="small" onClick={() => void copy()}>
              {isCopied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {isCopied ? text.lobby.copied : text.lobby.copy}
            </Button>
          )}
          {"share" in navigator && (
            <Button
              size="small"
              aria-label={text.lobby.share}
              onClick={() => void navigator.share({ title: "Wegzoll", url: link }).catch(() => {})}
            >
              <Share2 className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </section>
  );
};

const seatDetail = (
  text: ReturnType<typeof useText>,
  seat: SeatView,
  me: string | null,
): string => {
  if (seat.bot) return text.lobby.bot;
  if (!seat.online && seat.id !== me) return text.lobby.offline;
  return text.vehicles[seat.vehicle];
};

const Seats = () => {
  const { seats, me, isHost } = useView();
  const text = useText();
  return (
    <section className="grid gap-2">
      <h2 className="text-lg font-extrabold">{text.lobby.players(seats.length)}</h2>
      <ul className="grid gap-2">
        {seats.map((seat) => (
          <li key={seat.id} className="animate-rise">
            <NumberPlate
              vehicle={seat.vehicle}
              name={seat.name}
              detail={seatDetail(text, seat, me)}
              isFaded={!seat.online && seat.id !== me}
            >
              {seat.wins > 0 && (
                <span className="flex items-center gap-1 font-extrabold">
                  <Trophy className="-mt-0.5 size-4" strokeWidth={2.5} />
                  <span className="sr-only">{text.lobby.wins}</span>
                  {seat.wins}
                </span>
              )}
              {(seat.id === me || seat.host) && (
                <span className="rounded-md bg-highway-soft px-2 pt-1 pb-0.5 text-xs font-bold text-highway">
                  {seat.id === me ? text.lobby.you : text.lobby.host}
                </span>
              )}
              {isHost && seat.id !== me && (
                <button
                  type="button"
                  aria-label={text.lobby.remove(seat.name)}
                  onClick={() => void command({ _tag: "RemoveSeat", seat: seat.id })}
                  className="grid size-9 place-items-center rounded-full hover:bg-verge"
                >
                  <X className="size-5" />
                </button>
              )}
            </NumberPlate>
          </li>
        ))}
      </ul>
      {isHost && seats.length < MAX_SEATS && (
        <Button tone="quiet" onClick={() => void command({ _tag: "AddBot" })}>
          <Bot className="-mt-0.5 size-5" />
          {text.lobby.addBot}
        </Button>
      )}
    </section>
  );
};

const VehiclePicker = () => {
  const { seats, me } = useView();
  const text = useText();
  const mine = seats.find((seat) => seat.id === me)?.vehicle;
  return (
    <section>
      <h2 className="pb-2 text-lg font-extrabold">{text.lobby.chooseVehicle}</h2>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
        {Vehicle.literals.map((vehicle) => {
          const isTaken = vehicle !== mine && seats.some((seat) => seat.vehicle === vehicle);
          return (
            <button
              key={vehicle}
              type="button"
              disabled={isTaken}
              aria-pressed={vehicle === mine}
              onClick={() => void command({ _tag: "ChooseVehicle", vehicle })}
              className="flex flex-col items-center rounded-xl bg-verge px-1 pt-1 pb-2 text-center transition hover:bg-highway-soft disabled:opacity-35 disabled:grayscale aria-pressed:bg-town"
            >
              <VehiclePortrait vehicle={vehicle} className="size-16" />
              <span className="text-xs leading-tight font-bold">{text.vehicles[vehicle]}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const Lobby = () => {
  const { code, seats, me, isHost, settings } = useView();
  const text = useText();
  const [isPhoneOpen, setIsPhoneOpen] = useState(false);
  const canStart = seats.length >= 2;
  return (
    <div className="grid gap-6">
      <Invite />
      <Seats />
      {me && <VehiclePicker />}
      <section>
        <h2 className="pb-2 text-lg font-extrabold">{text.settings.title}</h2>
        <SettingsForm
          settings={settings}
          isDisabled={!isHost}
          onChange={(next) => void command({ _tag: "Configure", settings: next })}
        />
      </section>
      {me && <LeaveButton className="justify-self-start text-sm text-halt" />}
      <div className="sticky bottom-0 -mx-5 grid gap-2 bg-linear-to-t from-paper from-75% to-transparent px-5 pt-6 pb-2">
        {isHost ? (
          <Button size="large" disabled={!canStart} onClick={() => void command({ _tag: "Start" })}>
            {canStart ? text.lobby.start : text.lobby.needPlayers}
          </Button>
        ) : (
          <p className="rounded-2xl bg-verge px-4 pt-5 pb-4 text-center text-lg font-bold">
            {text.lobby.waiting}
          </p>
        )}
        {me && (
          <Button tone="quiet" className="max-[820px]:hidden" onClick={() => setIsPhoneOpen(true)}>
            <Smartphone className="-mt-0.5 size-5" />
            {text.phone.title}
          </Button>
        )}
      </div>
      <PhoneDialog code={code} isOpen={isPhoneOpen} onClose={() => setIsPhoneOpen(false)} />
    </div>
  );
};
