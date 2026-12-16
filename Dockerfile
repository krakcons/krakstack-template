# syntax=docker/dockerfile:1
FROM oven/bun:1.4.4 AS base
WORKDIR /app

FROM base AS manifests
COPY package.json bun.lock bunfig.toml ./

FROM manifests AS production-deps
# Keep the installed tree self-contained when copying it into the runtime.
RUN BUN_INSTALL_GLOBAL_STORE=0 bun install --frozen-lockfile --ignore-scripts --production

FROM manifests AS build
RUN bun install --frozen-lockfile --ignore-scripts
COPY . .
RUN bun run prepare

ARG VITE_SITE_URL
ARG VITE_KRAKSTACK_AUTH_URL
ARG VITE_KRAKSTACK_AUTH_PROJECT_ID

ENV VITE_SITE_URL=$VITE_SITE_URL
ENV VITE_KRAKSTACK_AUTH_URL=$VITE_KRAKSTACK_AUTH_URL
ENV VITE_KRAKSTACK_AUTH_PROJECT_ID=$VITE_KRAKSTACK_AUTH_PROJECT_ID
ENV KRAKSTACK_AUTH_URL=$VITE_KRAKSTACK_AUTH_URL

RUN bun run build

FROM base AS runtime
COPY --link --from=production-deps /app/node_modules ./node_modules
COPY --link --from=build /app/dist ./dist
COPY --link package.json server.ts ./

ARG VITE_KRAKSTACK_AUTH_URL
ENV KRAKSTACK_AUTH_URL=$VITE_KRAKSTACK_AUTH_URL
ENV NODE_ENV=production
USER bun
EXPOSE 3000
CMD ["bun", "server.ts"]
