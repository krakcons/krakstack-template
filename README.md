# KrakStack Template

A full-stack starter built with **Effect UI HTML** and **Effect HTTP**. It includes server-rendered public pages, English and French documentation, and an authenticated, organization-scoped task workspace with optimistic updates.

## Quick start

Use [Bun](https://bun.sh/) 1.4.4 (the version pinned in the Docker image). To use the API and task workspace, you'll also need a PostgreSQL database and a KrakStack Auth project.

```bash
cp .env.example .env
bun install --frozen-lockfile
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). The home and documentation pages don't need a database. For the API and workspace, update your `.env` using [`.env.example`](.env.example) as a reference:

- Set `DATABASE_URL` to your PostgreSQL database. Effect's Postgres migrator applies [the migrations](src/db/migrations) when the API initializes; there is no separate schema push step.
- Set `VITE_SITE_URL` to the app URL. Set `VITE_KRAKSTACK_AUTH_URL` and `VITE_KRAKSTACK_AUTH_PROJECT_ID` to your KrakStack Auth URL and project ID.
- Configure the server-side Auth settings in `.env.example`, including `KRAKSTACK_AUTH_URL`, the service API key, and `APP_SECRET`. Configure the project's webhook to point to `/api/webhooks/auth` on this app and copy its signing secret into `KRAKSTACK_AUTH_WEBHOOK_SECRET`. Keep secrets out of `VITE_` variables.

## How Effect UI fits together

| Start here | What it does |
| --- | --- |
| [`src/server.ts`](src/server.ts) | Renders localized pages per request with the Effect UI Vite plugin and sends `/api/*` requests to Effect HTTP. |
| [`src/app/app.ts`](src/app/app.ts), [`src/app/routes.ts`](src/app/routes.ts), [`src/app/browser.ts`](src/app/browser.ts) | Define the shared page component and typed routes, then hydrate the server-rendered app in the browser. Auth and admin pages load on the client. |
| [`src/components/`](src/components) | Holds shared UI, such as the locale and theme switchers. See [AGENTS.md](AGENTS.md#shared-components) for when to split behavior from rendering. |
| [`src/services/task/client/`](src/services/task/client), [`src/services/task/`](src/services/task) | Keep task UI, Queries, Commands, and tests in `client/` alongside the feature's schemas, typed API, and PostgreSQL implementation. |
| [`public/content/`](public/content), [`src/messages/`](src/messages) | Hold localized Markdown guides and Paraglide translation messages. Vite generates `src/paraglide/`; don't edit it directly. |

### Documentation

Add `public/content/en/<slug>.md` and `public/content/fr/<slug>.md` with YAML
frontmatter containing `title`, `description`, `section`, and `order`.
`introduction.md` is served at `/docs`. Other files use their relative path
under `/docs`; add `legacySlugs` for redirects. The template renders docs on
request, with no prerender step. The page passes `slug` and `locale` to the shared
`Docs` component. The [Docs service](src/lib/app-docs.server.ts) localizes URLs once
for documents, navigation, and search. The component's Query loads the article
and sidebar during SSR; live search uses the public API without starting the database.

Until the new Docs exports are published, the template pins a registry tarball
in `vendor/`. A normal `bun install` works without a sibling checkout or a
local link. Once the new exports are published, switch to the npm release and
remove the tarball and its Docker `COPY` instruction.

Keep local UI state in component Models, use Queries for server reads, and use Commands for writes. The task workspace keys its query by organization and applies optimistic patches for supported writes. Forms use native controls and Effect Schema; UI components use EffectCN primitives, KrakStack registry and Auth `/html` exports, and Tailwind CSS.

## API and integrations

- [Scalar API reference](http://localhost:3000/api/docs) and [OpenAPI spec](http://localhost:3000/api/openapi.json)
- [REST API guide](http://localhost:3000/docs/api-access) and [permissions reference](http://localhost:3000/docs/permissions). For operations that accept API keys, send the key in the `x-api-key` header.
- [MCP setup guide](http://localhost:3000/docs/mcp). The `/api/mcp` endpoint exposes read-only GET operations and forwards `x-api-key` for protected tools. It does not support OAuth sign-in.
- **CLI:** Set `VITE_SITE_URL` and, for protected operations, `KRAKSTACK_TEMPLATE_API_KEY`. Run `bun run cli --help` to discover commands and required inputs.

## Development commands

| Command | Description |
| --- | --- |
| `bun run dev` | Start Vite on port 3000 by default. |
| `bun run lint` | Run Oxlint. |
| `bun --bun run test` | Run Vitest. Database tests use a separate `TEST_DATABASE_URL`. |
| `bun check` | Run TypeScript type checking. |
| `bun run build` | Build browser assets to `dist/client` and the server handler to `dist/server`. |
| `bun run start` | Serve the production build via Effect HTTP on `PORT` (default `3000`). |

For production, run `bun run build` followed by `bun run start`, or build the included [Dockerfile](Dockerfile). Supply the public `VITE_` settings at build time and server secrets at runtime.

## Telemetry

Server telemetry is configured in [`src/lib/api-handler.ts`](src/lib/api-handler.ts); browser events and web vitals are configured in [`src/app/telemetry.ts`](src/app/telemetry.ts). To export telemetry, supply an OTLP/HTTP collector using the `OTEL_*` settings in [`.env.example`](.env.example). The template does not provision a collector. Review consent requirements and apply payload and rate limits before exposing browser ingestion publicly.
