FROM oven/bun:1.4.4

WORKDIR /app

# Env
ARG VITE_SITE_URL
ARG VITE_KRAKSTACK_AUTH_URL
ARG VITE_KRAKSTACK_AUTH_PROJECT_ID

ENV VITE_SITE_URL=$VITE_SITE_URL
ENV VITE_KRAKSTACK_AUTH_URL=$VITE_KRAKSTACK_AUTH_URL
ENV VITE_KRAKSTACK_AUTH_PROJECT_ID=$VITE_KRAKSTACK_AUTH_PROJECT_ID
ENV KRAKSTACK_AUTH_URL=$VITE_KRAKSTACK_AUTH_URL

# Install dependencies
COPY package.json bun.lock ./
COPY tmp/krak-stack-auth-0.6.0-org-switcher.tgz tmp/krak-stack-registry-site-sidebar-renderers.tgz ./tmp/
RUN bun install --frozen-lockfile --ignore-scripts

# Copy source
COPY . .

RUN bun run prepare
RUN bun run build

EXPOSE 3000

CMD ["bun", "run", "start"]
