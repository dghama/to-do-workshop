# To-Do Workshop

A TypeScript monorepo for a specification-driven To-Do application. It includes the React web app, Express API with interactive Swagger documentation, shared Zod contracts, PostgreSQL persistence, layered tests, and container workflows. SCRUM-16 adds creation of scheduled or unscheduled tasks through an accessible browser form and a versioned API endpoint.

## Requirements

- Node.js 24.11 or newer (Node.js 26 LTS is the project target)
- Corepack with pnpm 12.21.0
- Docker Engine with Docker Compose v2 for the container stack
- Chromium for browser E2E tests (install once with `corepack pnpm --filter @todo/e2e exec playwright install chromium`)

## Local setup

Create the ignored root `.env` using the local setup in [development](docs/development.md#environment), then:

```sh
corepack pnpm install
corepack pnpm db:generate
corepack pnpm dev
```

The web app is served at `http://localhost:5173`; the API listens at `http://localhost:3000`. `pnpm dev` rebuilds shared contracts first, then starts Vite and the API through nodemon. Common endpoints are:

| Method | Path                                     | Purpose                                     |
| ------ | ---------------------------------------- | ------------------------------------------- |
| `GET`  | `/api/v1/health`                         | Process liveness                            |
| `GET`  | `/api/v1/health/ready`                   | Database readiness                          |
| `POST` | `/api/v1/tasks`                          | Create a scheduled/unscheduled task         |
| `GET`  | `/api/v1/tasks?scheduledDate=YYYY-MM-DD` | List tasks for a device-local calendar date |
| `GET`  | `/api/v1/docs`                           | Interactive Swagger UI                      |
| `GET`  | `/api/v1/docs/openapi.json`              | Machine-readable OpenAPI document           |

Swagger UI is enabled by default outside production; set `API_DOCS_ENABLED=false` (or `true` in production) to control it explicitly. The live document is generated from the shared Zod contracts.

To provision PostgreSQL locally, start the Compose database and apply the checked-in migration:

```sh
docker compose up -d db
corepack pnpm db:migrate
corepack pnpm db:seed
```

Use local-only credentials for development and managed secrets for shared or production environments.

## Quality and tests

```sh
corepack pnpm lint
corepack pnpm format:check
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test
corepack pnpm test:api
corepack pnpm test:e2e
corepack pnpm test:e2e:all
corepack pnpm allure:report
corepack pnpm allure:open
```

`pnpm test` runs unit and integration suites. `pnpm test:api` runs the API-only Playwright project without launching a browser; `pnpm test:e2e` runs the Chromium project; `pnpm test:e2e:all` runs both. Playwright always starts its own servers; set `TODO_E2E_REUSE_SERVERS=1` only when you intentionally want to reuse servers you started yourself.

The migration data-preservation test requires a disposable PostgreSQL URL:

```sh
TODO_MIGRATION_TEST_DATABASE_URL=postgresql://user:password@127.0.0.1:5432/todo_migration_test?schema=public corepack pnpm test:migration
```

## CI and pull requests

`.github/workflows/ci.yml` mirrors these quality gates without deploying. It validates staging/production GitHub Environment settings, runs lint/format/typecheck, unit and integration tests, applies migrations and the migration-preservation test to a disposable PostgreSQL service, runs Semgrep and Gitleaks, and runs both Playwright projects with a dedicated PostgreSQL service and Chromium. The Allure HTML report is uploaded as a downloadable `allure-report` artifact.

For pushes and manual runs on `develop` or `main`, the environment job validates `staging` or `production`. Same-repository pull requests targeting `develop` validate `staging`; a same-repository `develop` → `main` pull request validates `production`. Fork pull requests and other pull requests targeting `main` do not access environment secrets. Configure the environments in **Settings > Environments** as described in [development](docs/development.md#github-environments).

The PR template suggests existing repository labels and provides an assignee field. Apply labels and assignees in GitHub's PR sidebar; templates can populate the description but cannot set those metadata fields.

## Spec Kit presets

Spec Kit customization sources live under [`presets/`](presets/). Install or
update the reusable Constitution-alignment workflow using the instructions in
[`presets/constitution-alignment/README.md`](presets/constitution-alignment/README.md).
The reusable SDD lifecycle customization is documented in
[`presets/sdd-customization/README.md`](presets/sdd-customization/README.md).
The Jira branching behavior is maintained separately in
[`presets/jira-branching/README.md`](presets/jira-branching/README.md).
Maintain preset sources there and use Specify to synchronize installed
`.specify/presets` and composed command/skill outputs; do not edit generated
copies directly.

## Docker

Use one cross-platform TypeScript command for Docker environments on Windows and Ubuntu. Create the appropriate ignored `.env`, `.env.test`, `.env.staging`, or `.env.production` file first:

```sh
corepack pnpm run env -- dev start
corepack pnpm run env -- dev rebuild
corepack pnpm run env -- dev stop
corepack pnpm run env -- dev migrate

corepack pnpm run env -- test start
corepack pnpm run env -- test test

corepack pnpm run env -- staging start
corepack pnpm run env -- staging rebuild
corepack pnpm run env -- staging migrate
corepack pnpm run env -- staging stop

corepack pnpm run env -- prod start
corepack pnpm run env -- prod rebuild
corepack pnpm run env -- prod migrate
corepack pnpm run env -- prod stop
```

`start` waits for service health checks; `rebuild` rebuilds and starts the stack; `stop` removes containers without deleting the database volume. `migrate` runs Prisma `migrate deploy` against the selected database and is safe to use in staging and production. Schema migrations are never run automatically on application startup. `test` runs the Docker API test profile and is restricted to the test environment. `config` validates Compose settings without starting services.

For source changes without image rebuilds, use the development overlay:

```sh
corepack pnpm docker:dev
corepack pnpm docker:dev:watch
docker compose -f docker-compose.yml -f docker-compose.dev.yml config
```

`docker:dev` uses `development` Docker targets, bind-mounts source, and lets nodemon restart the API and Vite hot-reload the web app. The overlay pins its Compose project to `todo-workshop-development` and overrides the runtime nginx port mapping with the Vite port, so it can run independently of the staging/runtime stack. `docker:dev:watch` watches manifests and rebuilds services when dependencies or Dockerfiles change. `docker:down` stops the overlay stack.

Supply staging and production values through an ignored local env file or a deployment secret manager; never commit `.env` or `.env.*` files. Production deployment still requires an appropriate secret manager, TLS/ingress, backup/restore procedures, and environment-specific operational review.

## Workspace

| Package           | Responsibility                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| `apps/web`        | React/TypeScript app, navigation, task modules, accessible form, and API client                  |
| `apps/api`        | Express/TypeScript API, layered feature modules, Swagger docs, middleware, health checks, Prisma |
| `packages/shared` | Zod contracts, schemas, constants, and inferred types                                            |
| `tests/e2e`       | Layered Playwright browser and API suites                                                        |

See [development](docs/development.md), [architecture](docs/architecture.md), [API conventions](docs/api.md), [testing](docs/testing.md), and [ADR 0001](docs/adr/0001-typescript-monorepo.md) for details.
