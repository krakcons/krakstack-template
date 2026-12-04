# AGENTS

## Core Rules

- If `PROJECT_AGENTS.md` exists in the repository root, read it immediately and treat it as additional mandatory project instructions.
- Prefer the smallest correct change that fits the existing architecture.
- Keep frontend and backend concerns separated unless a feature explicitly spans both.
- Use project conventions already present in nearby files before introducing new patterns.
- Do not edit generated or registry-managed files unless explicitly requested.

## i18n

- English and French are required for all public-facing strings.
- Translate public-facing strings with paraglide.js and the Vite plugin.
- Let the Paraglide Vite plugin compile translations automatically during development and builds. Do not run manual Paraglide compilation commands (such as `paraglide-js compile`) or rewrite `src/paraglide/`; doing so can conflict with the running Vite server and trigger reload loops.
- Store translations in `src/messages/en.json` and `src/messages/fr.json`.
- Import generated messages from `src/paraglide/messages` instead of hardcoding UI copy.

## Architecture

The application is divided into two areas: frontend and backend.

### Frontend

- Effect UI HTML with the Effect UI Vite plugin and localized document navigation.
- EffectCN primitives and KrakStack registry/auth HTML components.
- Native form controls and Effect Schema validation; no Effect Form dependency in app code.
- Effect service state for data loading and mutations.
- Prefer existing app form, table, dialog, and data-fetching patterns before adding new abstractions.

### Client State And Mutations

- Keep local state in component Models, server reads in Effect UI Queries, and mutations in Commands.
- Key queries by organization when data is tenant-scoped.
- Use `Query.patch` through a command's `optimistic` option when the result is predictable. Let Effect UI roll back failures and refetch the authoritative entry. For other writes, declare explicit invalidation targets.

### Backend

- Effect application services.
- Effect Postgres and Drizzle ORM for database access.
- Effect HttpApi, HttpServer, OpenAPI, and OpenTelemetry for API and runtime concerns.
- Effect durable workflows for long-running, retryable, or resumable orchestration.

## Folder Structure

- `public/` contains static assets.
- `scripts/` contains build and utility scripts.
- `tmp/` contains local temporary files that should not be committed.
- `src/app/` contains the HTML pages, shared UI and browser entry.
- `src/server.ts` is the Effect UI Vite plugin's HTTP route entry.
- `src/db/` contains Drizzle schema definitions.
- `src/lib/` contains shared utilities.
- `src/messages/` contains i18n source files.
- `src/paraglide/` contains generated i18n runtime. Do not edit directly.
- `src/services/` contains Effect service definitions, API handlers, schemas, and client state.
- `src/api.ts` defines the root Effect API.

## Code Practices

- Prefer arrow functions `() => void` over function expressions `function () {}` except where Effect generator APIs require `function*`.
- Avoid `as any`, `as Type`, and `as unknown` unless absolutely necessary.
- Use Effect `Schema` for validation. Do not use Zod or other validation libraries.
- Prefer Effect-native integrations over ad hoc boundaries: use `FetchHttpClient`/`HttpClient` instead of raw `fetch`, Effect `Schema` codecs such as `Schema.fromJsonString(...)` and `HttpClientResponse.schemaBodyJson(...)` instead of manual `JSON.parse` or custom validation, and typed Effect errors instead of broad `try`/`tryPromise` wrappers.
- Use `Effect.try` or `Effect.tryPromise` only when wrapping a non-Effect API that has no suitable Effect adapter; keep the boundary as small as possible and map failures into domain-specific errors.
- Annotate schemas with `.annotate({ identifier: "Name" })`.
- Use `Schema.toStandardSchemaV1(...)` when integrating Effect schemas with form validators.
- Use `Effect.fn` for service methods when practical.
- Add OpenTelemetry through Effect runtime patterns where relevant.

## Schema

- Use Effect `Schema` for all parsing, decoding, validation, and type-safe boundary checks.
- Define reusable schemas in the nearest `schema.ts` file and annotate them with `.annotate({ identifier: "Name" })`.
- Validate untrusted inputs at boundaries using Effect schema decoders, including API payloads, query params, route params, form inputs, external API responses, environment variables, JSON blobs, and persisted data.
- Do not write custom runtime validation such as `typeof value === "object"`, `Array.isArray(value)`, manual property checks, custom type guards, or ad hoc `JSON.parse` validation when an Effect `Schema` can express the shape.
- Prefer Effect codecs and helpers such as `Schema.decodeUnknown`, `Schema.decodeUnknownSync`, `Schema.fromJsonString(...)`, and `HttpClientResponse.schemaBodyJson(...)` over manual parsing.
- Keep validation failures typed and explicit. Map schema parse errors into domain-specific errors where needed instead of throwing broad errors.
- Use custom predicates only inside Effect schema refinements or filters, and only when the rule cannot be represented with built-in schema combinators.

## Services

Use service-based design for CRUD, features, integrations, and related domain concerns.

A typical service should use this structure:

- `src/services/<name>/schema.ts` defines Effect schemas, payload schemas, route params, and standard schema exports.
- `src/services/<name>/index.ts` implements the Effect `Context.Service` and exposes production and test layers where needed.
- `src/services/<name>/workflows.ts` defines versioned durable workflows and their activity orchestration.
- `src/services/<name>/api.group.ts` defines the HttpApiGroup contract.
- `src/services/<name>/api.builder.ts` wires the service into the root API with auth and error mapping.
- `src/app/<feature>/` owns client-side components, forms, Queries, and Commands.

Service methods should accept object inputs, scope by the current user or tenant where applicable, and avoid exposing cross-tenant data.

## Workflows

Use Effect durable workflows for operations that must survive interruption, retry individual steps, resume later, or coordinate multiple services over time.

- Define the shared `ClusterWorkflowEngine` layer in `src/services/workflow.ts` and provide its database and runner dependencies at the application composition root.
- Define service-owned workflows in `src/services/<name>/workflows.ts` with `Workflow.make(...)` and export their `toLayer(...)` implementation.
- Version workflow and activity names, such as `CreateExampleV1` and `PersistExampleV1`. Treat persisted workflow names and payload schemas as compatibility boundaries.
- Give every workflow a stable idempotency key derived from a caller-provided request or domain identifier.
- Wrap side effects in `Activity.make(...)` and define serializable Effect schemas for workflow payloads, successes, and typed errors.
- Keep HTTP, authentication, and request-specific concerns at the API boundary. Pass validated actor or tenant identifiers into the workflow payload.
- Keep durable orchestration in `workflows.ts`; keep reusable domain and persistence operations in the service.
- Compose each workflow layer with its service dependencies, then provide the shared workflow engine layer at the application root.

## API

- Define the root API in `src/api.ts`.
- Merge service API groups into the root API with `.add(...)`.
- Keep OpenAPI annotations on the root API.
- OpenAPI documentation is served at `/api/docs`.
- MCP server support is served at `/api/mcp` and should use `@krak-stack/httpapi-mcp`.
- CLI support should use `@krak-stack/httpapi-cli`.

## Tooling

- Use KrakStack Components where possible and keep installed registry components current.
- Prefer KrakStack's `<feature>/html` exports for registry and auth components; use EffectCN for primitives.

## Testing

- Test meaningful behavior and regression risks: business rules, authorization, tenant isolation, persistence, state transitions, validation, and error handling. Include focused regression tests for bug fixes when practical.
- Do not add or run tests solely for copy, translations, documentation, styling, layout, or static markup unless explicitly requested. Test UI changes only when meaningful behavior changes.
- Reuse existing coverage and prefer the smallest test at the lowest effective layer; do not duplicate cases across unit, integration, and end-to-end tests.
- Use Vitest with `@effect/vitest`, importing `describe`, `expect`, and `it` from it. Keep `*.test.ts` / `*.test.tsx` beside code; use `it.effect` and `Effect.provide(...)` for Effect programs.
- Isolate mutable state with fresh test layers or explicit resets.
- Persistence tests must use real Postgres through `TEST_DATABASE_URL`, never `DATABASE_URL`; pure logic needs no database. Run migrations first and use `SqlClient` with parameterized SQL for setup and cleanup.

## Checks

- Match checks to risk; do not run everything by default. Run focused tests for behavior changes and broader suites only when needed.
- Documentation-only changes need no application tests or type checks. For copy or presentation changes, use formatting, compilation checks, or visual review only when useful.
- Use Bun 1.4.3's `bun check` command for TypeScript changes when practical; scope `bun lint` and `bun fmt` to changed files when supported and avoid unrelated churn.
- Report checks run and blockers; never imply unrun checks passed.

## Examples

KrakStack examples are the canonical architecture reference for this project. Prefer the configured `krakstack` project reference. If it is unavailable, use `https://github.com/krakcons/krakstack/tree/main/src/agent-examples`.

Before implementing or substantially refactoring one of the areas below, read the corresponding KrakStack example and the nearest equivalent implementation in this repository.

| Task                  | Required KrakStack reference                |
| --------------------- | ------------------------------------------- |
| Effect service        | `src/agent-examples/service/service.ts`     |
| Effect schemas        | `src/agent-examples/service/schema.ts`      |
| Durable workflows     | `src/agent-examples/service/workflows.ts`   |
| Workflow engine layer | `src/services/workflow.ts`                  |
| HttpApi contract      | `src/agent-examples/service/api.group.ts`   |
| HttpApi handlers      | `src/agent-examples/service/api.builder.ts` |
| Root API registration | `src/agent-examples/service/api-entry.ts`   |
| Forms                 | `src/agent-examples/service/form.tsx`       |
| Tables                | `src/agent-examples/service/table.tsx`      |

<!-- intent-skills:start -->

## Skill Loading

Before substantial work:

- Skill check: run `npx @tanstack/intent@latest list`, or use skills already listed in context.
- Skill guidance: if one local skill clearly matches the task, run `npx @tanstack/intent@latest load <package>#<skill>` and follow the returned `SKILL.md`.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.

<!-- intent-skills:end -->
