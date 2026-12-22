import type { MatchCode } from "@wegzoll/contracts";
import { Result } from "effect";
import { useEffect, useState } from "react";
import { useText } from "~/i18n/index.ts";
import { call } from "~/lib/api.ts";
import { reachableOrigin } from "~/lib/links.ts";
import { notify } from "~/lib/notice.ts";
import { useSession } from "~/session/session.ts";
import { QrCode } from "./qr-code.tsx";
import { Dialog } from "./ui/dialog.tsx";

const PairingCode = ({ code }: { readonly code: MatchCode }) => {
  const text = useText();
  const lanHost = useSession((state) => state.lanHost);
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    let isGone = false;
    const load = async () => {
      const reply = await call((api) => api.CreatePairing());
      if (isGone) return;
      if (Result.isSuccess(reply)) setToken(reply.success);
      else notify(reply.failure);
    };
    void load();
    return () => {
      isGone = true;
    };
  }, []);
  return (
    <div className="grid justify-items-center gap-4 pb-3 text-center">
      <p className="text-lg leading-snug">{text.phone.text}</p>
      {token ? (
        <QrCode
          value={`${reachableOrigin(lanHost)}/pair/${token}?match=${code}`}
          label={text.phone.title}
          className="size-64 ring-2 ring-ink"
        />
      ) : (
        <div className="size-64 animate-pulse rounded-xl bg-verge" />
      )}
      <p className="text-sm font-medium text-gravel">{text.phone.expires}</p>
    </div>
  );
};

export const PhoneDialog = ({
  code,
  isOpen,
  onClose,
}: {
  readonly code: MatchCode;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) => {
  const text = useText();
  return (
    <Dialog title={text.phone.title} isOpen={isOpen} onClose={onClose}>
      {isOpen && <PairingCode code={code} />}
    </Dialog>
  );
};
