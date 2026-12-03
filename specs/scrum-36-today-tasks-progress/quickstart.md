# Quickstart Validation: View Today's Tasks and Progress

## Prerequisites

- Node.js `>=24.11.0`, Corepack, and pnpm `12.21.0`.
- Dependencies installed using the repository's documented setup.
- A disposable PostgreSQL database for the real API E2E checks. Do not point test commands at a production or shared database.
- Chromium installed for browser E2E checks.

Apply the existing migrations explicitly to the disposable test database before starting Playwright:

```powershell
$env:DATABASE_URL = "<disposable PostgreSQL URL>"
corepack pnpm db:migrate
$env:TODO_E2E_DATABASE_URL = $env:DATABASE_URL
```

## Validation commands

Run the documented repository quality gates:

```powershell
corepack pnpm lint
corepack pnpm format:check
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test
```

Run the real API tests against the disposable database and the browser journey:

```powershell
corepack pnpm test:api
corepack pnpm test:e2e
```

`test:api` runs the API-only Playwright project; the GET task-list journey requires the disposable PostgreSQL database. `test:e2e` runs the Chromium project and also starts the API/web servers. If database or Chromium setup is unavailable, report the skipped check rather than treating mocks as persistence or browser verification.

## Observable scenarios

1. **Today and other dates**: Create tasks dated today, a different date, and no date. Request today's local date. The response and dashboard include only today's dated tasks.
2. **Reconciled counts**: Use a mix of completed and remaining today tasks. Verify completed plus remaining equals the visible list size and percentage equals completed divided by total.
3. **All complete**: Make every in-scope task completed. Verify the list state and 100% summary.
4. **No tasks**: Query a date with no tasks. Expect HTTP 200 with an empty list and an empty UI state, with no percentage or progress value.
5. **Invalid query**: Omit or provide an invalid `scheduledDate`. Expect a safe 400 query-validation envelope.
6. **Load failure and retry**: Fail the dashboard request, verify a visible/announced error rather than an empty success, then restore the response and retry.
7. **Accessibility**: Verify semantic headings and list, textual progress, progress accessible name/value, keyboard focus and retry; manually review the journey with a screen reader. Existing manifests do not declare an automated axe scanner.
8. **Completion/reopen**: Not covered by this foundation. AC3 remains blocked until SCRUM-21 supplies the completion/reopen flow and query invalidation integration.

## Contract and model references

- [Today task list API contract](contracts/today-tasks.openapi.yaml)
- [Task and derived summary model](data-model.md)
- [SCRUM-36 specification](spec.md)

## Validation record

- `corepack pnpm lint` — passed.
- `corepack pnpm format:check` — failed because these 12 unchanged files are not Prettier-formatted: `.github/agents/sdd-delivery.agent.md`, `.github/workflows/ci.yml`, `docker-compose.dev.yml`, `docs/development.md`, `presets/sdd-customization/commands/plan.md`, `presets/sdd-customization/commands/tasks.md`, `presets/sdd-customization/preset.yml`, `presets/sdd-customization/README.md`, `presets/sdd-customization/templates/plan-template.md`, `presets/sdd-customization/templates/tasks-template.md`, `workflows/sdd-delivery/README.md`, and `workflows/sdd-delivery/workflow.yml`. All files changed for this feature pass a scoped Prettier check.
- `corepack pnpm typecheck` — passed.
- `corepack pnpm build` — passed.
- `corepack pnpm test` — passed; 116 shared, API, web, and API-integration tests.
- `corepack pnpm test:api` — passed; 35 Playwright API tests, including the Prisma date filter, against a fresh disposable PostgreSQL container. Migrations were applied and the container and volume were removed afterward.
- `corepack pnpm test:e2e` — passed; 26 Chromium browser tests, including dashboard states, keyboard navigation, and theme contrast.
- Manual screen-reader review was not performed; it requires a human assistive-technology review. The automated keyboard and contrast checks do not substitute for that review.
