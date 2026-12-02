# Architecture

## Workspace boundaries

```mermaid
flowchart LR
  Browser["React + TypeScript web app"] -->|"HTTP /api/v1"| API["Express + TypeScript API"]
  API --> Shared["Shared Zod contracts"]
  Web["Vite build"] --> Shared
  API --> Prisma["Prisma 7 client + PostgreSQL adapter"]
  Prisma --> DB["PostgreSQL"]
  E2E["Playwright browser + API suites"] --> Browser
  E2E --> API
```

- `apps/web` owns browser routing, layout, environment parsing, feature UI and the typed fetch client. Only `VITE_` variables are exposed to browser code.
- `apps/api` separates application construction from process startup so HTTP behavior can be tested without opening a listening port. Middleware owns request IDs, security headers, CORS, rate limiting, structured logs, validation, and error responses; `docs/` generates the OpenAPI document from shared schemas and serves Swagger UI.
- `packages/shared` publishes explicit ESM and declaration-file exports from its TypeScript build. Shared API contracts are organized by module and re-exported from the package root for stable consumption.
- `apps/api/prisma` holds the PostgreSQL schema, migrations, and TypeScript seed entrypoint. Prisma 7 uses a driver adapter and `prisma.config.ts`.
- `tests/e2e` is a layered suite: environment config, constants and test data, factories, API clients, page objects/components, reusable steps, assertions, fixtures, and thin specs. Database migrations are an explicit operator action, never a container startup side effect.

## Feature and cross-cutting folders

Each workspace keeps cross-cutting concerns in dedicated folders and feature code in cohesive modules:

| Workspace         | Cross-cutting folders                                                                                             | Feature module layout                                                                      |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `apps/api`        | `config/`, `constants/`, `db/`, `docs/`, `errors/`, `logging/`, `middleware/`, `utils/`, `test-utils/`            | `modules/{health,tasks}/{domain,application,infrastructure,presentation}/` + `*.module.ts` |     | `apps/web` | `app/navigation/`, `components/`, `config/`, `constants/`, `pages/`, `services/`, `styles/`, `test-utils/` | `modules/{home,tasks}/{constants,types,components,pages,services,utils}/` |
| `packages/shared` | `constants/`, `contracts/`, `schemas/`, `test-utils/`                                                             | `modules/{health,tasks}/{constants,schemas,types}/`                                        |
| `tests/e2e`       | `config/`, `src/{constants,data,factories,clients,pages,components,steps,fixtures,mocks,assertions,utils,types}/` | `specs/{api,browser}/`                                                                     |

`apps/api/src/app.ts` is the process composition root: it injects logger, database check, clock/ID generators, and use-case dependencies into feature modules and owns no business logic. `apps/web/src/app/navigation/routes.tsx` owns route definitions; paths live in `apps/web/src/constants/navigation.ts`. The shared package validates payloads once in Zod schemas and publishes inferred types, so API and web never hand-write the contract.

### API feature layering

Each API feature follows a one-way dependency flow: `presentation → application → domain`, with `infrastructure` implementing application ports and a `*.module.ts` file wiring the layers.

```text
modules/tasks/
├── domain/entities/          # TaskEntity: invariants, identity, timestamps
├── domain/errors/            # Domain validation errors
├── application/dtos/         # CreateTaskDto + shared Zod contract alias
├── application/interfaces/   # TaskRepository output port
├── application/use-cases/    # CreateTaskUseCase (orchestration only)
├── infrastructure/persistence/# Prisma repository adapter + row mapper
├── presentation/controllers/ # Domain ↔ shared response DTO mapping
├── presentation/validators/  # HTTP body validation
├── presentation/routes/      # Thin Express handlers
├── __tests__/                # Use-case, mapper, controller, integration tests
└── tasks.module.ts           # Feature composition root
```

`health` follows the same convention without a domain entity because it is stateless: liveness/readiness use cases call a `DatabaseHealthCheck` port implemented by the `db/health-check` adapter. Domain code never imports Express, Prisma, or shared Zod schemas; application code never imports Prisma; presentation never owns business rules.

## Path aliases

Import aliases remove deep relative paths and make ownership explicit:

- API: `@api/*`, `@config/*`, `@constants/*`, `@db/*`, `@docs/*`, `@errors/*`, `@logging/*`, `@middleware/*`, `@modules/*`, `@utils/*`, `@test-utils/*`
- Web: `@app/*`, `@components/*`, `@config/*`, `@constants/*`, `@modules/*`, `@pages/*`, `@services/*`, `@styles/*`, `@test-utils/*`
- Shared: `@shared/*`, `@constants/*`, `@modules/*`, `@schemas/*`, `@contracts/*`, `@test-utils/*`
- E2E: `@e2e/*`, `@config/*`, `@constants/*`, `@data/*`, `@factories/*`, `@fixtures/*`, `@mocks/*`, `@pages/*`, `@components/*`, `@clients/*`, `@steps/*`, `@assertions/*`, `@utils/*`, `@test-types/*`

NodeNext workspaces (API, shared, E2E typechecking) use `.js` suffixes on relative and alias specifiers; the web workspace uses extensionless aliases with Vite bundler resolution. Jest configs map every alias, and `tsc-alias` rewrites API/shared aliases in emitted JavaScript so compiled output runs under Node without a loader.

## Runtime behavior

The API liveness endpoint confirms that the process is serving requests. The readiness endpoint performs a database query and returns 503 when PostgreSQL is not reachable. `POST /api/v1/tasks` validates the shared `CreateTaskRequestSchema`, persists a complete (`completed: false`) task through a repository adapter, and returns the task in the standard success envelope.

All API errors use an `{ error: { code, message, requestId, details? } }` envelope. Successful JSON responses use `{ data }`. A validated incoming `X-Request-Id` is echoed; otherwise the API generates one and includes it in response headers, logs, and error envelopes.

`apps/api/src/docs` is a documentation module, not a feature module: `openapi-document.ts` converts shared Zod contracts to OpenAPI 3.0.3 schemas, `docs.routes.ts` serves `/api/v1/docs/openapi.json` and Swagger UI, and a docs-scoped Helmet policy allows Swagger UI's inline styles without weakening other routes. The composition root mounts it before the versioned-route rate limiter when `API_DOCS_ENABLED` resolves true.

## Development refresh

`pnpm dev` starts the web Vite server and the API through nodemon. `apps/api/nodemon.json` watches API source, Prisma files, and shared source; on change it rebuilds shared contracts and the API, then restarts the compiled server. In containers, `docker-compose.dev.yml` bind-mounts source into the `development` image targets so the same nodemon/Vite reload loops work inside containers, while manifest changes trigger a Compose rebuild via `develop.watch`.
