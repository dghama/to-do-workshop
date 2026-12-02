# Development

## Environment

Create `.env` at the repository root, using your own local-only password consistently in the following template. The API and Prisma configuration load that file explicitly; process-level environment variables take precedence. `VITE_API_BASE_URL` is the only browser-exposed environment value.

```dotenv
NODE_ENV=development
API_PORT=3000
API_DOCS_ENABLED=true
WEB_PORT=5173
POSTGRES_PORT=5432
POSTGRES_DB=todo_dev
POSTGRES_USER=todo
POSTGRES_PASSWORD=replace-with-local-password
LOG_LEVEL=info
WEB_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://todo:replace-with-local-password@localhost:5432/todo_dev?schema=public
DATABASE_URL_DOCKER=postgresql://todo:replace-with-local-password@db:5432/todo_dev?schema=public
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

`API_DOCS_ENABLED` accepts `true`, `false`, `1`, or `0`. When omitted, Swagger docs are on except when `NODE_ENV=production`. This keeps `/api/v1/docs` and `/api/v1/docs/openapi.json` available in local, test, and staging stacks while allowing an explicit production decision.

URL-encode special characters in the password in both database URLs. These placeholders are not production credentials.

Optional E2E overrides are `TODO_E2E_API_BASE_URL`, `TODO_E2E_WEB_BASE_URL`, and `TODO_E2E_DATABASE_URL`. The migration data-preservation suite uses its own `TODO_MIGRATION_TEST_DATABASE_URL`; never point it at a developer or production database.

The API can start without PostgreSQL so that liveness remains usable. Readiness reports 503 until the configured database is reachable. To initialize the local database, start the `db` Compose service and run `pnpm db:migrate`; seeding is optional.

## Local refresh

`pnpm dev` builds `packages/shared` once and then starts both apps in parallel:

- Web: Vite serves `apps/web` on port 5173 with HMR.
- API: nodemon watches `apps/api/src`, `apps/api/prisma`, `packages/shared/src`, the root TypeScript base config, and API config files. On change it rebuilds shared contracts and the API, then restarts the compiled server. Tests and generated output are ignored.

`apps/api/package.json` keeps `dev:tsx` as a lightweight alternative (`tsx watch`) when the full build/restart cycle is not needed.

```sh
corepack pnpm dev
```

## Docker environments

`scripts/environment.ts` provides one Node/TypeScript entry point for Windows and Ubuntu. Create local environment files (`.env` for development; `.env.test`, `.env.staging`, and `.env.production` for the other environments), then use:

```sh
corepack pnpm run env -- <dev|test|staging|prod> <start|rebuild|stop|migrate|test|config>
```

`start` waits for health checks. The database health check authenticates with the configured credentials and executes `SELECT 1` before the API starts. If credentials change after a database volume has been initialized, update the local URL and database role consistently; changing the environment file does not reinitialize or reset existing data. `rebuild` builds the service images and starts them. `stop` runs Compose `down` but deliberately preserves database volumes. `migrate` runs Prisma `migrate deploy`; migrations are explicit, not applied at startup. `test` runs the Docker API test profile and is only allowed in the test environment. `config` validates the selected Compose setup. Compose project names and database volumes are isolated per environment.

The base `docker-compose.yml` uses production-style `runtime` targets. `docker-compose.dev.yml` is an overlay that switches API and web to `development` targets, bind-mounts source, maps the Vite port, and adds `develop.watch` rebuild rules for manifest changes. It pins the Compose project to `todo-workshop-development` and uses `ports: !override` so Vite replaces the runtime nginx mapping instead of binding the same host port twice:

```sh
corepack pnpm docker:dev
corepack pnpm docker:dev:watch
docker compose -f docker-compose.yml -f docker-compose.dev.yml config
corepack pnpm docker:down
```

`docker:dev` runs the same nodemon/Vite reload loops inside non-root containers. Generated Prisma files and shared build output use Docker volumes so they remain writable independently of host file ownership; the API and web containers share the build output volume. `docker:dev:watch` watches `package.json`, lockfile, and Dockerfile changes that a bind mount cannot apply. Validate the combined configuration with the `config` command before starting the stack.

Never put staging/production secrets in source control. Populate ignored local files or inject secret-manager values in deployments. Migration tests always use a disposable database. If deployment is added later, use protected GitHub Environments with environment-scoped secrets rather than exposing production values to pull-request jobs. No environment action removes volumes or performs a schema reset.

Choose distinct host ports if dev, test, staging, and production Compose projects need to run alongside one another. Compose service-to-service URLs should use the service name and container port (for example, `db:5432`), not the host-published port.

## GitHub Environments

`.github/workflows/ci.yml` validates environment configuration without deploying. In **Settings > Environments**, configure `staging` and `production`, including deployment-branch restrictions and any required reviewers. In each, set variables `NODE_ENV`, `API_PORT`, `WEB_PORT`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `LOG_LEVEL`, `WEB_ORIGIN`, and `VITE_API_BASE_URL`; set secrets `POSTGRES_PASSWORD`, `DATABASE_URL`, and `DATABASE_URL_DOCKER`. `NODE_ENV` must equal the environment name. The job checks PostgreSQL URL syntax, port ranges, allowed `LOG_LEVEL` values, and Compose configuration without printing resolved values or starting services.

On pushes and manual runs, `develop` validates `staging` and `main` validates `production`. Same-repository pull requests targeting `develop` validate `staging`, and same-repository `develop` → `main` pull requests validate `production`. Fork pull requests and other pull requests targeting `main` do not access either environment. Restrict who can push branches and configure environment protection rules or reviewers as appropriate. An unconfigured environment fails its validation job with missing setting names. All test databases are disposable CI services; no job deploys the application.

Git ignores `.env` and `.env.*` files recursively. To stop tracking an environment file that was previously committed without deleting the local copy, run `git rm --cached -- path/to/.env`, then commit the removal. This does not erase Git history: rotate any credentials that were ever committed or shared, and follow your organization's incident process. Git ignore does not prevent an explicit forced add.

## TypeScript conventions

- Keep application, test, shared package, Prisma config/seed, and runnable source in `.ts` or `.tsx`.
- Use the strict root `tsconfig.base.json`; browser code uses Vite bundler resolution and Node packages use NodeNext. `ignoreDeprecations: "6.0"` is set because TypeScript 6 deprecates `baseUrl`, which the alias maps still require.
- Prefer path aliases over deep relative imports: API uses `@docs/...`, `@modules/...`, `@middleware/...`, `@test-utils/...`; web uses `@components/...`, `@pages/...`, `@services/...`; shared uses `@schemas/...`, `@contracts/...`; E2E uses `@fixtures/...`, `@pages/...`, `@steps/...`, and `@test-types/...`. See [architecture](architecture.md#path-aliases) for the full list.
- NodeNext workspaces use `.js` suffixes on relative and alias specifiers. Web aliases are extensionless. Jest configs map every alias, and `tsc-alias` rewrites API/shared aliases in emitted JavaScript.
- Keep runtime package exports explicit and generated shared declarations in `packages/shared/dist`.
- ESLint and Prettier configs use their native configuration formats; they do not make application source JavaScript.
- Run `pnpm typecheck` independently from Jest. Jest uses Babel to transpile TypeScript and does not replace type checking.

## Commit hook

The root `simple-git-hooks` pre-commit hook runs `corepack pnpm lint`. It is installed during `corepack pnpm install` on Ubuntu and Windows (with Git for Windows available). Reinstall it after changing hook configuration with `corepack pnpm exec simple-git-hooks`.

## Useful commands

| Command                 | Purpose                                                              |
| ----------------------- | -------------------------------------------------------------------- |
| `pnpm dev`              | Build shared exports, then start web (Vite) and API (nodemon)        |
| `pnpm build`            | Build workspace packages in dependency order                         |
| `pnpm typecheck`        | Typecheck API, shared, web, E2E, and scripts                         |
| `pnpm test`             | Run unit and integration suites                                      |
| `pnpm test:migration`   | Run the migration data-preservation suite with a disposable database |
| `pnpm test:e2e:all`     | Run both Playwright API and browser projects                         |
| `pnpm db:generate`      | Generate the Prisma client                                           |
| `pnpm db:migrate`       | Apply committed migrations                                           |
| `pnpm db:seed`          | Insert the stable sample Task row                                    |
| `pnpm docker:up`        | Build and start the production-style Compose stack                   |
| `pnpm docker:dev`       | Start the bind-mounted development stack with hot reload             |
| `pnpm docker:dev:watch` | Watch manifests and rebuild development containers on change         |
| `pnpm docker:down`      | Stop the development Compose stack without deleting data             |
