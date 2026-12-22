import { useEffect } from "react";

export const useWakeLock = (): void => {
  useEffect(() => {
    if (!("wakeLock" in navigator)) return undefined;
    let lock: WakeLockSentinel | undefined;
    let isGone = false;
    const acquire = async () => {
      if (document.hidden || isGone) return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (isGone) await lock.release();
      } catch {
        lock = undefined;
      }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      isGone = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
    };
  }, []);
};
