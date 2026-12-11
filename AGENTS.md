# KrakStack React template

Read `AGENTS.md` and `AGENTS.react.md` in the `@krakstack` reference, or use the [shared guide on GitHub](https://github.com/krakcons/krakstack/blob/main/AGENTS.md). Read `PROJECT_AGENTS.md` if present. Local rules take precedence.

- The template uses React with TanStack Start and TanStack Router. Use Effect service state for data loading and mutations.
- Keep the existing Effect Postgres and Drizzle conventions. Drizzle schemas live in `src/db/`.
- The application MCP is served at `/api/mcp` and uses `@krak-stack/httpapi-mcp`.
