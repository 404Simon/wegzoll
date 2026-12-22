const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

export const reachableOrigin = (lanHost: string | null): string => {
  const { protocol, hostname, port, origin } = window.location;
  if (!LOOPBACK.has(hostname) || !lanHost) return origin;
  return `${protocol}//${lanHost}${port ? `:${port}` : ""}`;
};
