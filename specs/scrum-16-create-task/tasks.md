# Tasks: Create a Task

**Input**: Design documents from `/specs/scrum-16-create-task/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Verification is required for behavior, contract, data, API, UI, accessibility, and migration changes.

**Organization**: Tasks are grouped by the P1 user story so SCRUM-16 can be implemented and validated as one independently deliverable increment. Paths below reflect the final senior-level workspace layout.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Establish feature module locations and shared development context

- [x] T001 Create the task module directories and public export points in `apps/api/src/modules/tasks/`, `apps/web/src/modules/tasks/`, and `packages/shared/src/modules/tasks/`
- [x] T002 Add the task route and navigation entry in `apps/web/src/app/navigation/routes.tsx`, with paths in `apps/web/src/constants/navigation.ts`
- [x] T003 Inspect the task migration and shared export conventions in `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/20261126160000_create_task_fields/migration.sql`, and `packages/shared/src/index.ts`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared contracts and persistence prerequisites that block all story work

**CRITICAL**: No user story implementation can begin until these contracts and migration foundations are complete.

- [x] T004 Extend `Task` in `apps/api/prisma/schema.prisma` with `title`, optional `description`, optional `scheduledDate`, optional `startTime`, optional `endTime`, and `completed` defaulting to `false`
- [x] T005 Create the reviewed Prisma migration in `apps/api/prisma/migrations/20261126160000_create_task_fields/migration.sql`, preserving existing task rows
- [x] T006 [P] Create shared create request/response schemas in `packages/shared/src/modules/tasks/schemas/task.schemas.ts` and shared date/time primitives in `packages/shared/src/schemas/date-time.schemas.ts`
- [x] T007 [P] Export task types, schemas, and constants from `packages/shared/src/modules/tasks/{types,schemas,constants}/index.ts`, `packages/shared/src/modules/tasks/index.ts`, and `packages/shared/src/index.ts`
- [x] T008 [P] Add shared contract unit tests in `packages/shared/src/modules/tasks/__tests__/task.schemas.test.ts`
- [x] T009 Run `corepack pnpm --filter @todo/shared build && corepack pnpm typecheck` to verify shared contracts compile after the foundation changes

**Checkpoint**: Shared task contract and persistence foundation ready

---

## Phase 3: User Story 1 - Create a Scheduled or Unscheduled Task (Priority: P1) MVP

**Goal**: Allow a planner to create a valid incomplete task with optional description and local scheduling, or an unscheduled task.

**Independent Test**: Submit valid dated and unscheduled tasks, blank-title and invalid-time submissions, and a save failure through the API and browser journey; verify the observable success, validation, loading, disabled, and error outcomes required by FR-001 through FR-015 and SC-001 through SC-005.

### Tests for User Story 1

- [x] T010 [P] [US1] Add API contract tests in `apps/api/src/modules/tasks/__tests__/tasks.routes.integration.test.ts`, covering required title, optional fields, 201 success, 400 validation, and 500 save failure envelopes (FR-001-FR-013)
- [x] T011 [P] [US1] Add task service unit tests in `apps/api/src/modules/tasks/__tests__/tasks.service.test.ts`, covering whitespace-only title, equal or earlier end time, start-only, end-only, and unscheduled data (FR-006-FR-008, BR-001-BR-004)
- [x] T012 [P] [US1] Add React Testing Library form tests in `apps/web/src/modules/tasks/__tests__/CreateTaskPage.test.tsx` and utility tests in `apps/web/src/modules/tasks/utils/__tests__/task-form.utils.test.ts`, covering initial, loading, disabled, validation, success, and save-error states (FR-009, FR-012-FR-015)
- [x] T013 [P] [US1] Add Playwright API scenarios in `tests/e2e/specs/api/{create-task,validation,malformed-input,not-found,request-id}.api.spec.ts` (SC-001-SC-004)
- [x] T014 [P] [US1] Add Playwright browser journey scenarios in `tests/e2e/specs/browser/{create-task,home,navigation,accessibility}.spec.ts` (SC-001-SC-003)

### Implementation for User Story 1

- [x] T015 [P] [US1] Implement task constants and types in `apps/api/src/modules/tasks/{constants,types}/`, with route dependencies injected from the composition root
- [x] T016 [US1] Implement the create service in `apps/api/src/modules/tasks/services/task.service.ts`, creating tasks with `completed=false` and preserving optional description/date/start/end values (FR-002-FR-005, FR-010, BR-005)
- [x] T017 [US1] Implement shared input validation in `packages/shared/src/modules/tasks/schemas/task.schemas.ts` and time-range rules in the same schema, rejecting whitespace-only title and end <= start (FR-006-FR-009, BR-001-BR-004)
- [x] T018 [US1] Mount the task router at `/api/v1/tasks` in `apps/api/src/app.ts` using existing request correlation, validation, rate-limit, and error middleware (FR-008-FR-013)
- [x] T019 [P] [US1] Implement the web create-task API service in `apps/web/src/modules/tasks/services/create-task.ts` using the shared Zod contracts (FR-011-FR-013)
- [x] T020 [P] [US1] Implement task form components and accessible field feedback in `apps/web/src/modules/tasks/components/TaskForm.tsx`, `TaskFieldError.tsx`, and `TaskSuccess.tsx` (FR-009, FR-015)
- [x] T021 [US1] Implement the task creation page and loading/disabled/success/error states in `apps/web/src/modules/tasks/pages/CreateTaskPage.tsx` (FR-011-FR-015)
- [x] T022 [US1] Add the task creation route in `apps/web/src/app/navigation/routes.tsx` and export the feature page from `apps/web/src/modules/tasks/index.ts` (FR-011)

**Checkpoint**: User Story 1 independently creates dated or unscheduled tasks and reports validation/save outcomes accessibly

---

## Phase 4: Data, Contract, and Migration Verification

**Purpose**: Prove persistence and public contract changes against the repository's isolation and quality workflows

- [x] T023 [P] Apply and validate the task migration against a disposable PostgreSQL test database using `corepack pnpm db:generate` and `corepack pnpm db:migrate`; all committed migrations applied and `corepack pnpm test:migration` passed (2 tests)
- [x] T024 [P] Run API integration tests with `corepack pnpm test:integration` and confirm created tasks preserve validated fields and begin incomplete
- [x] T025 [P] Run contract and unit verification with `corepack pnpm test:unit` and confirm shared/API validation cases pass
- [x] T026 Run browser/API runtime verification with `corepack pnpm test:e2e:all` against a disposable PostgreSQL database and Playwright-managed servers; 57/57 tests passed (23 chromium, 34 api-smoke)
- [x] T027 Add migration data-preservation checks in `apps/api/src/modules/tasks/__tests__/tasks.migration.integration.test.ts` proving existing Task rows remain valid and retain existing title/completed values after the migration

---

## Phase 5: Accessibility and Cross-Cutting Verification

**Purpose**: Validate user-facing quality, repository gates, and no-false-success behavior

- [x] T028 [P] Add automated keyboard, label, focus-order, and contrast checks for the task creation journey in `tests/e2e/specs/browser/accessibility.spec.ts` and `tests/e2e/src/assertions/a11y.assertions.ts`
- [ ] T029 [P] Perform manual keyboard and screen-reader verification for labels, field errors, loading/disabled state, success, and save error
- [x] T030 Run `corepack pnpm lint`, `corepack pnpm format:check`, `corepack pnpm typecheck`, and unit/integration suites before completion
- [ ] T031 Run secret and security scans applicable to the feature; `.github/workflows/ci.yml` configures Semgrep and Gitleaks, but those checks have not been executed locally in this workspace
- [x] T032 Validate the feature against `specs/scrum-16-create-task/quickstart.md` and report the exact commands run and pass/fail result

---

## Phase 6: Senior-Level Refactor and Documentation

**Purpose**: Separate concerns, remove deep relative imports, rebuild tests, and make container refresh predictable

- [x] T033 [P] Split cross-cutting concerns into dedicated folders and cohesive feature modules across API, web, shared, and E2E; keep `apps/api/src/app.ts` as a thin composition root
- [x] T034 [P] Replace deep relative imports with workspace path aliases and add `tsc-alias` so compiled API/shared JavaScript runs under Node without a loader
- [x] T035 [P] Reorganize unit tests into `__tests__/` folders with alias-aware Jest configs and shared/API/web test utilities
- [x] T036 Build the layered E2E architecture (`config`, constants, data, factories, clients, pages, components, steps, assertions, fixtures, mocks, utils, types) and 57 discovered API/browser scenarios
- [x] T037 Integrate nodemon for API refresh, add `development` Docker targets plus `docker-compose.dev.yml`, and root `docker:dev`/`docker:dev:watch` commands
- [x] T038 Update `README.md`, `docs/architecture.md`, `docs/testing.md`, `docs/development.md`, `docs/api.md`, and this task list to match the final layout

**Checkpoint**: The repository has consistent folder ownership, alias-based imports, layered tests, and documented hot-reload workflows

---

## Phase 7: Layered Backend Architecture

**Purpose**: Replace flat service/repository/type folders with explicit domain, application, infrastructure, and presentation layers

- [x] T039 Refactor `apps/api/src/modules/{tasks,health}` into `domain/`, `application/`, `infrastructure/`, and `presentation/` layers with `*.module.ts` composition roots; add task entity, DTO, repository port, use case, mapper, controller, validator, and integration coverage; update architecture/testing/API docs

**Checkpoint**: API features have one-way dependencies, injectable use cases, persistence adapters behind ports, and thin HTTP controllers

---

## Phase 8: API Documentation

**Purpose**: Publish a live, machine-readable contract and interactive Swagger UI without duplicating shared schemas

- [x] T040 Add `apps/api/src/docs` with an OpenAPI 3.0.3 document generated from shared Zod contracts, Swagger UI at `/api/v1/docs`, JSON at `/api/v1/docs/openapi.json`, a docs-scoped Helmet policy, an `API_DOCS_ENABLED` toggle, a docs API client, layered E2E scenarios, and documentation updates

**Checkpoint**: Swagger UI and the generated OpenAPI document are verified by API integration, unit, and E2E tests and documented across the workspace

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies
- **Foundational (Phase 2)**: Depends on Setup; blocks all user story work
- **User Story 1 (Phase 3)**: Depends on Foundational completion
- **Data/Contract/Migration Verification (Phase 4)**: Depends on User Story 1 implementation
- **Accessibility/Polish (Phase 5)**: Depends on User Story 1 implementation and relevant verification
- **Refactor/Documentation (Phase 6)**: Applies across all completed phases before handoff
- **Layered Backend (Phase 7)**: Depends on the completed feature implementation and refactor/documentation phase
- **API Documentation (Phase 8)**: Depends on the shared contracts and the thin API composition root

### User Story Dependencies

- **User Story 1 (P1)**: Independent; no later user story dependency

### Within User Story 1

- Contract and API/web tests come before or alongside implementation but do not impose test-first development
- Data model and shared contracts before API/web consumption
- API create route before browser create journey integration
- Core implementation before end-to-end validation

## Parallel Opportunities

- T006-T008 shared contract tasks can proceed together.
- T010-T014 verification tasks can proceed in parallel after contracts are stable.
- T015 and T019-T020 independent module files can proceed in parallel.
- T023-T025 verification commands can run in parallel only when backed by isolated database/test processes.
- T028-T029 accessibility verification can proceed in parallel.

## Parallel Example: User Story 1

```text
T010 - API contract/integration tests
T011 - API service unit tests
T012 - React form unit tests
T013 - Playwright API scenarios
T014 - Playwright browser scenarios
T015 - API constants/types
T019 - Web API service
T020 - Accessible form components
```

## Implementation Strategy

### MVP First

1. Complete Setup and Foundational phases
2. Complete User Story 1 tests and implementation
3. STOP and validate the dated/unscheduled create journey independently
4. Run migration, contract, API, browser, and accessibility verification

### Incremental Delivery

This feature is one P1 story and therefore constitutes the MVP increment. Later stories should consume the completed task model and creation contract without reopening SCRUM-16 scope.
