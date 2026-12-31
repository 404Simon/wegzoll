# Deployment

You need an x86-64 server with Docker Compose, and a reverse proxy that serves HTTPS and supports WebSockets. The proxy must share a Docker network with Wegzoll.

## Start the server

1. Create the folders. The container runs as user 1000, who must own `data`:

   ```sh
   mkdir -p wegzoll/data && cd wegzoll
   sudo chown 1000:1000 data
   ```

2. Download [compose.yml](../compose.yml):

   ```sh
   curl -fLO https://raw.githubusercontent.com/404Simon/wegzoll/main/compose.yml
   ```

3. If your proxy's Docker network is not called `pangolin`, write its name to `.env`:

   ```sh
   echo WEGZOLL_PROXY_NETWORK=my-network > .env
   ```

4. Start Wegzoll:

   ```sh
   docker compose up -d
   ```

The compose file publishes no port on the host. Only containers in the proxy network can reach the server.

## Pangolin

These steps assume that Newt runs in Docker on the same server and is in the `pangolin` network.

1. In the Pangolin dashboard, create a public HTTPS resource and choose its domain, for example `wegzoll.example.org`.
2. Add a target on the site where Newt runs. Use the method `http`, the host `wegzoll` and the port `4400`.
3. Turn off Platform SSO in the resource's authentication settings. Pangolin turns it on by default, and players without a Pangolin account can't get past it.
4. Leave the custom Host header empty. Wegzoll rejects WebSocket connections if the Host header differs from the domain in the browser.
5. Open the domain, register and create a match. Invite links and QR codes use the domain you opened.

Without Platform SSO, anyone who knows the domain can register. To limit access, set a PIN or passcode on the resource and send it to your players. They also need it on each phone they pair.

## Other proxies

Forward the domain to `http://wegzoll:4400`. Pass the original Host header and allow WebSocket upgrades on `/api/rpc`. In Caddy, this is enough:

```
wegzoll.example.org {
    reverse_proxy wegzoll:4400
}
```

Players must use HTTPS. The compose file sets `SECURE_COOKIES`, so browsers don't keep a login made over plain HTTP.

## Update

```sh
docker compose pull && docker compose up -d
```

From a checkout of this repository, `just deploy <host>` does the same over SSH. It expects the folder at `~/deployments/wegzoll` on the server.

`latest` is the newest commit on `main` that passed the tests. Each build also has a tag with its commit, such as `sha-8e39df4`, which you can use to pin a version. Running matches resume after the restart.

## Back up

All accounts and matches are in `data`. Stop the server while you copy the folder:

```sh
docker compose stop
sudo tar -czf wegzoll-backup.tar.gz data
docker compose start
```
