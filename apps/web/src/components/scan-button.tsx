import { useRouter } from "@tanstack/react-router";
import { ScanQrCode } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useText } from "~/i18n/index.ts";
import { scannedPath } from "~/lib/links.ts";
import { useIsCompact } from "~/lib/use-media.ts";
import { Button } from "./ui/button.tsx";
import { Dialog } from "./ui/dialog.tsx";

const startScanning = async (
  video: HTMLVideoElement,
  signal: AbortSignal,
  onScan: (value: string) => void,
): Promise<void> => {
  const { frameLoop, QRCanvas, rearCamera } = await import("qr/dom.js");
  if (signal.aborted) return;
  const camera = await rearCamera(video);
  if (signal.aborted) {
    camera.stop();
    return;
  }
  const canvas = new QRCanvas();
  const readFrame = async () => {
    const value = await camera.readFrame(canvas, true);
    if (typeof value === "string" && !signal.aborted) onScan(value);
  };
  const stopLoop = frameLoop(() => void readFrame(), video);
  signal.addEventListener("abort", () => {
    stopLoop();
    camera.stop();
  });
};

const Scanner = () => {
  const text = useText();
  const { history } = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [hint, setHint] = useState<"aim" | "foreign" | "blocked">("aim");

  useEffect(() => {
    if (!video.current) return undefined;
    const scan = new AbortController();
    startScanning(video.current, scan.signal, (value) => {
      const path = scannedPath(value, window.location.origin);
      if (!path) {
        setHint("foreign");
        return;
      }
      scan.abort();
      history.push(path);
    }).catch(() => setHint("blocked"));
    return () => scan.abort();
  }, [history]);

  return (
    <div className="grid gap-4 pb-3 text-center">
      <video
        ref={video}
        muted
        playsInline
        className="aspect-square w-full rounded-xl bg-ink object-cover"
      />
      <output className="text-lg leading-snug">{text.scan[hint]}</output>
    </div>
  );
};

export const ScanButton = () => {
  const text = useText();
  const isCompact = useIsCompact();
  const [isOpen, setIsOpen] = useState(false);
  if (!isCompact || !("mediaDevices" in navigator)) return null;
  return (
    <>
      <Button tone="secondary" onClick={() => setIsOpen(true)} className="w-full">
        <ScanQrCode className="-mt-0.5 size-5" strokeWidth={2.5} />
        {text.scan.title}
      </Button>
      <Dialog title={text.scan.title} isOpen={isOpen} onClose={() => setIsOpen(false)}>
        {isOpen && <Scanner />}
      </Dialog>
    </>
  );
};
