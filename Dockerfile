FROM node:24-trixie-slim AS build
COPY --from=oven/bun:1.5 /usr/local/bin/bun /usr/local/bin/bun
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/server/package.json apps/server/
COPY apps/web/package.json apps/web/
COPY packages/contracts/package.json packages/contracts/
COPY packages/game/package.json packages/game/
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @wegzoll/web build
RUN bun compile --trim --asset apps/web/dist --asset apps/server/drizzle --outfile wegzoll apps/server/src/main.ts
RUN mkdir /data

FROM gcr.io/distroless/base-debian13
COPY --from=build /app/wegzoll /wegzoll
COPY --from=build --chown=1000:1000 /data /data
ENV DATABASE_FILE=/data/wegzoll.db
USER 1000:1000
VOLUME /data
EXPOSE 4400
CMD ["/wegzoll"]
