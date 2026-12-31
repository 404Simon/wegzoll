const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

export const reachableOrigin = (lanHost: string | null): string => {
  const { protocol, hostname, port, origin } = window.location;
  if (!LOOPBACK.has(hostname) || !lanHost) return origin;
  return `${protocol}//${lanHost}${port ? `:${port}` : ""}`;
};

const APP_PATH = /^\/(m|pair)\/[^/]+$/;

export const scannedPath = (value: string, origin: string): string | null => {
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  return url.origin === origin && APP_PATH.test(url.pathname) ? url.pathname + url.search : null;
};
