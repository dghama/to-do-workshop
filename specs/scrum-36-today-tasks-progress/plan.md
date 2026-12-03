# Implementation Plan: View Today's Tasks and Progress

**Branch**: `feature/scrum-36-today-tasks-progress` | **Date**: 2026-12-02 | **Spec**: [spec.md](spec.md)

**Input**: [SCRUM-36](https://adghammobelite.atlassian.net/browse/SCRUM-36)

## Summary

Build the SCRUM-36 dashboard foundation: query tasks for the browser's device-local calendar date, display that list with completed/remaining counts and a non-empty-day percentage, and provide loading, empty, success, and retryable error states. The smallest compatible design adds a date-filtered `GET /api/v1/tasks` contract, shared validation/schema, a task-module read use case and repository query, and a React Query-backed home dashboard. SCRUM-21 (complete/reopen) is still To Do and blocks the live refresh integration required by AC3; the user authorized proceeding with the foundation only. AC3 must remain explicitly incomplete.

## Technical Context

**Language/Version**: TypeScript; Node.js `>=24.11.0` (Node.js 26 LTS is the project target).

**Primary Dependencies**: Existing React, React Router, TanStack React Query, Express, Zod, Prisma 7, and PostgreSQL packages; no new dependency planned.

**Storage**: Existing PostgreSQL `Task` rows via Prisma. `scheduledDate` and `completed` already exist; no schema change or migration is planned.

**Testing**: Jest and React Testing Library for unit/UI tests; Supertest for API integration; Playwright for real API and Chromium journeys.

**Target Platform**: Existing browser application and versioned API. Repository E2E evidence covers Chromium; no broader browser support target is documented.

**Project Type**: pnpm TypeScript monorepo with a React web application, Express API, shared contracts, and Playwright E2E package.

**Performance Goals**: No numeric performance target is specified by SCRUM-36 or repository documentation.

**Constraints**: The browser supplies a validated local `YYYY-MM-DD` date; the API filters by that exact date. The user confirmed the dashboard includes all tasks available in the current application context, without adding auth or owner filtering. No migration or completion/reopen mutation is in scope. AC3 integration depends on SCRUM-21 and remains blocked.

**Scale/Scope**: One dashboard view and a date-filtered task read contract. No task volume or concurrency target is documented.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

**Before research: PASS for the authorized foundation**

- **I. Modular monolith and boundaries**: Keep browser behavior in `apps/web`, task read logic in `apps/api/src/modules/tasks`, and request/response schemas in `packages/shared`; do not reach across private module internals.
- **II. Contracts and deliberate evolution**: Use the existing `/api/v1` boundary, shared Zod schemas, documented success/error envelopes, and React Query. Add only the required query validation and list response contract.
- **III. Secure data and reliable operations**: Validate the date query, use the existing safe error envelope, and do not add or imply user authentication/ownership rules. The user explicitly selected the current app-context task scope. Read existing fields only; no migration or data mutation.
- **IV. Accessible experiences**: Provide semantic task-list and progress content, textual as well as visual progress, keyboard-operable retry, and WCAG 2.2 AA checks.
- **V. Verifiable quality**: Add behavior-focused unit, API integration, and E2E coverage; use a disposable PostgreSQL database for real persistence verification. Report AC3 as blocked, not passed.

**After design: PASS for the foundation; AC3 remains blocked.** The design retains the package boundaries, adds a backward-compatible endpoint and schema, introduces no dependency or database migration, and identifies automated and manual accessibility checks. No Constitution violation is introduced. Completion/reopen query invalidation is deliberately excluded until SCRUM-21 is available.

## Project Structure

### Documentation (this feature)

```text
specs/scrum-36-today-tasks-progress/
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   └── today-tasks.openapi.yaml
├── quickstart.md
└── tasks.md
```

### Source Code (repository root)

```text
apps/api/src/modules/tasks/
├── application/
│   ├── interfaces/task.repository.ts
│   └── use-cases/                 # date-filtered task-list use case
├── infrastructure/persistence/    # Prisma scheduledDate query
└── presentation/                  # query validation, controller, GET route

apps/api/src/docs/openapi-document.ts
apps/api/src/constants/api.constants.ts
docs/api.md
README.md
packages/shared/src/modules/tasks/schemas/task.schemas.ts
apps/web/src/modules/home/
├── pages/HomePage.tsx
├── services/                      # today-task query
└── __tests__/HomePage.test.tsx
apps/web/src/services/api-client.ts
tests/e2e/specs/api/               # real API and PostgreSQL filtering
tests/e2e/specs/browser/           # dashboard and accessibility journey
```

**Structure Decision**: Extend existing task and home modules. Keep task filtering and persistence in the API module, the stable date/list schemas in shared, and dashboard state/UI in the home module. The listed new subpaths are planned additions under actual existing package/module roots; no new workspace or deployment component is introduced.

## Complexity Tracking

No Constitution violations or additional projects require justification.

## Repository Alignment and Verification Strategy

### Repository Evidence

- `apps/web/src/app/navigation/routes.tsx` mounts `HomePage` at `/`; `apps/web/src/modules/home/pages/HomePage.tsx` is currently an informational landing view with a test in `apps/web/src/modules/home/__tests__/HomePage.test.tsx`.
- `apps/web/src/app/providers.tsx` already provides TanStack React Query, with retry and a 30-second stale time. `apps/web/src/services/api-client.ts` unwraps `{ data }`, validates Zod responses, supports `AbortSignal`, and translates safe API errors.
- `apps/api/src/modules/tasks/presentation/routes/task.routes.ts` currently exposes only `POST /tasks`; `TasksController`, `TaskRepository`, and `createPrismaTaskRepository` currently support creation only. Add the read operation through those same module layers rather than querying Prisma from a route.
- `apps/api/prisma/schema.prisma` already stores `scheduledDate` as a local calendar string and `completed` as a Boolean. No schema migration is necessary for the dashboard foundation.
- `packages/shared/src/modules/tasks/schemas/task.schemas.ts` defines `TaskSchema`; `LocalDateSchema` validates real `YYYY-MM-DD` calendar dates. `packages/shared/src/index.ts` re-exports task schemas.
- `apps/api/src/docs/openapi-document.ts` generates live OpenAPI from shared schemas; `apps/api/src/constants/api.constants.ts` contains the established safe error codes, currently without a query-validation code.
- The task API integration convention is `apps/api/src/modules/tasks/__tests__/tasks.routes.integration.test.ts`, built with `createTestApp` and Supertest. Real API tests live in `tests/e2e/specs/api/`; Playwright starts the API with `TODO_E2E_DATABASE_URL` and runs the API-only project without Chromium.
- Browser test and accessibility patterns are in `tests/e2e/specs/browser/` and `tests/e2e/src/assertions/a11y.assertions.ts`; existing checks cover semantics, keyboard journey and contrast. No axe-core or equivalent scanner dependency is declared in `tests/e2e/package.json`.
- Quality commands documented by `README.md` and `docs/testing.md`: `corepack pnpm lint`, `corepack pnpm format:check`, `corepack pnpm typecheck`, `corepack pnpm build`, `corepack pnpm test`, `corepack pnpm test:api`, and `corepack pnpm test:e2e`.

### Architecture and Verification Impact

Add `GET /api/v1/tasks?scheduledDate=YYYY-MM-DD`. The browser derives the local date from local calendar fields (not `toISOString()`), and passes that date to the server. Validate the query with the existing shared `LocalDateSchema`; the API repository returns only rows matching that exact `scheduledDate`, excluding unscheduled rows. Return `{ data: Task[] }`, validating the list with a shared Zod schema. Invalid/missing dates use an additive `INVALID_REQUEST_QUERY` error code rather than mislabeling query input as an invalid body. Update the live OpenAPI document from the same schemas and document the endpoint in `docs/api.md` and the README endpoint table.

The home view uses one date-keyed React Query result for the task list and derives counts and percentage from those same rows, preventing list/summary drift. Override the provider's 30-second stale time with query-local `staleTime: 0` so opening the dashboard revalidates; do not change global defaults. Show no percentage for an empty list and round the non-empty display to the nearest whole percentage as recorded in the spec. Use the existing loading/error patterns and retry mechanism; render semantic task-list content, a native or equivalently accessible progress indicator, and visible text containing counts and progress. Do not add a completion mutation. There is currently no completion/reopen API or UI; query invalidation after that operation is blocked by SCRUM-21.

Verification maps to the specification:

- **SC-001 / FR-001**: unit-test local date formatting at local date boundaries; API integration tests verify exact-date filtering, exclusions, empty results, and invalid/missing query values.
- **SC-002 / FR-002–003**: focused UI tests verify counts and percentage against mixed complete/incomplete result sets, including all-complete.
- **SC-003 / FR-004**: UI and API tests verify empty state and no percentage for an empty result.
- **SC-004 / FR-005**: blocked; do not claim this acceptance criterion is delivered or verified until SCRUM-21 is implemented and its state-change flow can invalidate/refetch the today-task query.
- **FR-006, FR-008–009**: UI tests cover loading, recoverable failure, retry and successful recovery.
- **SC-005 / FR-007**: automated DOM/semantic assertions and existing contrast/keyboard E2E patterns; a manual screen-reader review remains a human verification item. No automated axe scanner is currently declared.
- A real Playwright API test against a disposable PostgreSQL database verifies the Prisma read/query path. Supertest unit/integration mocks alone are not considered proof of database behavior.

No schema migration, data backfill, or database recovery procedure is needed because the feature reads existing task fields only. Existing CI jobs and quality gates are sufficient; no pipeline change is planned.

## Feature Impact Assessment

| Area          | Classification         | Repository evidence and affected requirements                                                                                                                | Validation                                                                        |
| ------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Database      | Existing functionality | `Task.scheduledDate` and `Task.completed` already exist in `apps/api/prisma/schema.prisma`; query only, no migration. FR-001–003.                            | Disposable-PostgreSQL API E2E selection test; no migration test.                  |
| Backend / API | New                    | Task module supports only create today; add date-filtered read use case, repository method, query validation, and OpenAPI operation. FR-001, FR-006, FR-008. | Supertest tests, shared schema tests, OpenAPI test, real API E2E.                 |
| Frontend / UI | New                    | Home page is an informational shell; React Query provider and reusable loading/error components already exist. FR-001–009 except blocked AC3 integration.    | Jest/RTL home-page state and summary tests; Chromium journey.                     |
| Unit testing  | Existing functionality | Jest and RTL already cover task services, forms, and page states.                                                                                            | `corepack pnpm test` plus focused workspace tests.                                |
| E2E testing   | Existing functionality | Playwright has separate API and Chromium projects and starts app servers using documented environment values.                                                | `corepack pnpm test:api` with disposable PostgreSQL and `corepack pnpm test:e2e`. |

## Feature Risk and Verification Decisions

| Area                   | Decisions and evidence                                                                                                                                                                                                                                                                                                                                  | Verification or blocker                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Security and ownership | The API has no authentication/authorization middleware or task-owner field in the current task model. Jira leaves user filtering unspecified; the user confirmed all tasks available in the current application context, with no new auth or owner filtering. The endpoint stays within the current API boundary and does not claim per-user isolation. | Validate query input and ensure the response is filtered only by requested scheduled date. Do not introduce user identity assumptions. This decision does not add authentication to the product. |
| Data and migration     | Read existing `scheduledDate` and `completed` values; no schema changes or writes. The task repository is extended with a date-filtered query.                                                                                                                                                                                                          | Verify real Prisma query behavior through a disposable PostgreSQL-backed API E2E test. No migration or migration-preservation test applies.                                                      |
| API / UI               | Additive `GET /api/v1/tasks?scheduledDate=...` returns a standard success envelope of shared Task objects. Web computes the browser-local date and derives summary from the returned rows. The existing generic error code set needs `INVALID_REQUEST_QUERY` for invalid/missing query input.                                                           | Test valid/invalid query, standard envelopes, exact filtering, safe server errors, OpenAPI route/schema, and loading/error/empty/success UI.                                                     |
| Accessibility          | User-visible dashboard uses semantic headings/list, text paired with progress indicator, announcements, and keyboard-operable retry. Existing E2E checks cover contrast/keyboard patterns; package manifests do not include axe-core.                                                                                                                   | Add focused semantic and keyboard/contrast checks; record manual screen-reader review as not run by the automated test suite.                                                                    |
| Dependency             | Jira links SCRUM-21 (To Do) as a blocker. Current repository has no completion/reopen flow; AC3 requires that flow to update/refetch the today query.                                                                                                                                                                                                   | Defer AC3 integration and verification. Do not mark SCRUM-36 complete until SCRUM-21 is delivered and the integration is validated.                                                              |
