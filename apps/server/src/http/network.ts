import { networkInterfaces } from "node:os";

const VIRTUAL_INTERFACE = /^(docker|br-|veth|virbr|tun|tailscale|vmnet)/;

export const lanHost = (): string | null =>
  Object.entries(networkInterfaces())
    .filter(([name]) => !VIRTUAL_INTERFACE.test(name))
    .flatMap(([, entries]) => entries ?? [])
    .find((entry) => entry.family === "IPv4" && !entry.internal)?.address ?? null;
