# Tasks: View Today's Tasks and Progress

**Input**: Design documents from `specs/scrum-36-today-tasks-progress/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/`, and `quickstart.md`

**Verification**: Include behavior, API contract, database, UI, and accessibility verification. Tests are planned at the layer that proves each acceptance criterion; no test-first sequence is required.

**Organization**: Tasks are grouped by the single user story. SCRUM-21 integration is explicitly blocked and is not included in the foundation MVP.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel because files and prerequisites are independent.
- **[Story]**: User-story reference (`US1`) for story-phase tasks.
- Include concrete repository paths and requirement references in every behavior task.

## Phase 1: Setup

**Purpose**: Project initialization and basic structure.

No setup tasks are needed. The existing pnpm workspace, packages, test runners, and database configuration are reused; no dependencies or environment files are added.

---

## Phase 2: Foundational

**Purpose**: Establish the shared contract and query-error vocabulary required by the API and web story.

- [x] T001 [P] Add `GetTasksByScheduledDateQuerySchema` and `TaskListResponseSchema` using the existing `LocalDateSchema` and `TaskSchema` in `packages/shared/src/modules/tasks/schemas/task.schemas.ts`; cover valid, missing, invalid-calendar, and empty-list values in `packages/shared/src/modules/tasks/__tests__/task.schemas.test.ts` (FR-001, FR-004).
- [x] T002 [P] Add the `INVALID_REQUEST_QUERY` code to `apps/api/src/constants/api.constants.ts` so invalid or missing dashboard date input is not mislabeled as an invalid request body (FR-008).

**Checkpoint**: Shared task-list and query contracts are available; user-story work can proceed.

---

## Phase 3: User Story 1 - Review Today's Workload (Priority: High)

**Goal**: Show the tasks scheduled for the browser's current local date, with an accurate summary and clear load states.

**Independent Test**: Against a controlled task set containing today's, other-date, and unscheduled tasks, verify the API list and dashboard show only today's tasks; for non-empty sets verify counts and percentage, and for an empty set verify the empty state with no percentage.

### API and data behavior

- [x] T003 [US1] Add the date-filtered list operation to `apps/api/src/modules/tasks/application/interfaces/task.repository.ts` and implement its use case in `apps/api/src/modules/tasks/application/use-cases/list-tasks-by-date.use-case.ts`; cover empty and matching results in `apps/api/src/modules/tasks/__tests__/list-tasks-by-date.use-case.test.ts` (FR-001, FR-004).
- [x] T004 [US1] Implement the exact `scheduledDate` filter using Prisma `findMany` in `apps/api/src/modules/tasks/infrastructure/persistence/prisma-task.repository.ts`, mapping returned records through the existing task mapper; the existing schema already stores the needed fields, so do not add a migration (FR-001).
- [x] T005 [US1] Add query validation, controller/module wiring, and `GET /tasks` handling in `apps/api/src/modules/tasks/presentation/validators/list-tasks-query.validator.ts`, `apps/api/src/modules/tasks/presentation/controllers/tasks.controller.ts`, `apps/api/src/modules/tasks/presentation/routes/task.routes.ts`, `apps/api/src/modules/tasks/tasks.module.ts`, and `apps/api/src/app.ts`; verify valid, missing, malformed, and impossible dates, safe repository failures, and standard envelopes in `apps/api/src/modules/tasks/__tests__/tasks.routes.integration.test.ts` using an injected use case (FR-001, FR-004, FR-006, FR-008).
- [x] T006 [US1] Document the required `scheduledDate` query, list response, and query-validation error in `apps/api/src/docs/openapi-document.ts`; verify the live document in `apps/api/src/docs/__tests__/openapi-document.test.ts` and keep `specs/scrum-36-today-tasks-progress/contracts/today-tasks.openapi.yaml` aligned (FR-001, FR-008).

### Device-local date and web query

- [x] T007 [P] [US1] Add a local-calendar `YYYY-MM-DD` formatter in `apps/web/src/modules/home/utils/get-device-local-date.ts` and tests in `apps/web/src/modules/home/__tests__/get-device-local-date.test.ts`; use local date fields rather than UTC conversion to cover the device-timezone boundary (FR-001, SC-001).
- [x] T008 [US1] Add the home-module task query in `apps/web/src/modules/home/services/get-today-tasks.ts`, using the shared schemas and `apps/web/src/services/api-client.ts`; verify query-string construction, response parsing, empty results, and safe failures in `apps/web/src/modules/home/__tests__/get-today-tasks.test.ts` (FR-001, FR-004, FR-008).

### Dashboard UI and verification

- [x] T009 [US1] Replace the informational home content with the date-keyed React Query dashboard in `apps/web/src/modules/home/pages/HomePage.tsx` and set query-local `staleTime: 0` to revalidate on dashboard entry; add progress/list components under `apps/web/src/modules/home/components/`, update `apps/web/src/modules/home/constants/home.constants.ts` and `apps/web/src/styles/global.css`, and render semantic task names, saved completion states, reconciled counts, text plus visual progress, nearest-whole-number percentage for non-empty lists, loading, empty, and retryable error states (FR-001–004, FR-006–009).
- [x] T010 [US1] Cover mixed, all-complete, empty, loading, request-failure/retry, and accessible progress rendering in `apps/web/src/modules/home/__tests__/HomePage.test.tsx`; assert counts and percentage against the same returned task set (FR-002–004, FR-006–009; SC-002, SC-003, SC-005).
- [x] T011 [P] [US1] Extend `tests/e2e/src/clients/tasks-api.client.ts` and add `tests/e2e/specs/api/list-tasks.api.spec.ts` to create dated and undated tasks and verify the real Prisma-backed query includes only the requested date; run against the disposable PostgreSQL database configured by `TODO_E2E_DATABASE_URL`, not a mock (FR-001; SC-001).
- [x] T012 [US1] Extend `tests/e2e/src/mocks/api.mock.ts` and `tests/e2e/src/pages/home.page.ts`, then add dashboard journeys to `tests/e2e/specs/browser/home.spec.ts` for loaded task list/progress, empty state, load error/retry, and semantic/keyboard behavior (FR-001–004, FR-006–009; SC-001–003, SC-005).
- [x] T013 [P] [US1] Document `GET /api/v1/tasks?scheduledDate=YYYY-MM-DD`, device-local date semantics, empty response, and query errors in `docs/api.md` and the endpoint table in `README.md` (FR-001, FR-004, FR-008).
- [ ] T014 [US1] **BLOCKED until SCRUM-21 is implemented**: connect its saved complete/reopen flow to refetch or invalidate the today-task query in `apps/web/src/modules/tasks/` and `apps/web/src/modules/home/`; add regression coverage proving the listed task, counts, and percentage refresh after both state transitions (FR-005; SC-004). Do not implement a separate completion mutation in SCRUM-36.

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Complete human accessibility review and run the applicable repository gates for the foundation.

- [ ] T015 Manually review the dashboard journey for keyboard operation, visible focus, and screen-reader announcements; record findings or unavailable assistive-technology checks in `specs/scrum-36-today-tasks-progress/quickstart.md` (FR-007; SC-005).
- [x] T016 From the repository root, run `corepack pnpm lint`, `corepack pnpm format:check`, `corepack pnpm typecheck`, `corepack pnpm build`, `corepack pnpm test`, `corepack pnpm test:api`, and `corepack pnpm test:e2e`; record exact results and any unavailable disposable-database or Chromium checks. AC3 is not part of this foundation validation (SC-001–003, SC-005).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No setup tasks; the existing workspace is sufficient.
- **Foundational (Phase 2)**: T001 and T002 have no dependency on each other and must both finish before the API/UI story consumes their schemas and error code.
- **User Story 1 (Phase 3)**: Depends on Phase 2. The API read path must exist before web integration and live API E2E. The local date helper can proceed independently after Phase 2.
- **Polish (Phase 4)**: Human accessibility review follows the browser journey. Automated quality gates follow the foundation implementation and tests.

### User Story Dependencies

- **US1 (High)**: The foundation can proceed without the SCRUM-21 implementation, as explicitly authorized. Task T014 remains blocked by external Jira dependency SCRUM-21; SCRUM-36 is not complete until T014 and AC3 are verified.

### Within User Story 1

- T003 precedes T004 and T005; T005 precedes T006.
- T007 can run in parallel with T003/T004 after Phase 2.
- T008 depends on T001, T005, and T007; T009 depends on T008; T010 and T012 depend on T009.
- T011 can run after T004/T005, independently of dashboard UI work.
- T013 can run after T006 and independently of application code changes.
- T015 depends on T012. T014 is blocked externally, not by an unfinished SCRUM-36 implementation task.

### Parallel Opportunities

- **Phase 2**: T001 and T002 touch separate files and can run together.
- **API and date utility**: T007 can run alongside T003/T004 after shared schemas are ready.
- **Independent verification/docs**: T011 can run alongside UI work after the API is ready; T013 can run alongside UI work after the OpenAPI contract is ready.
- Do not parallelize tasks that modify the same module, test, or documentation file.

---

## Parallel Example: User Story 1

```text
After T001 and T002:
Task: "Implement/test the local device-date formatter in apps/web/src/modules/home/utils/get-device-local-date.ts and apps/web/src/modules/home/__tests__/get-device-local-date.test.ts (T007)"
Task: "Implement/test the task-list use case in apps/api/src/modules/tasks/application/ and apps/api/src/modules/tasks/__tests__/list-tasks-by-date.use-case.test.ts (T003)"

After the API read route is ready:
Task: "Verify exact-date filtering against disposable PostgreSQL in tests/e2e/specs/api/list-tasks.api.spec.ts (T011)"
Task: "Document the endpoint in docs/api.md and README.md (T013)"
```

## Implementation Strategy

### Foundation MVP

1. Complete T001–T002.
2. Implement and verify the date-filtered API and dashboard under US1.
3. Validate SC-001, SC-002, SC-003, and applicable loading/error/accessibility behavior.
4. Stop with SCRUM-21/AC3 clearly blocked; this foundation is not a complete SCRUM-36 delivery.

### Incremental Delivery

1. Deliver the task-list API and device-local date query.
2. Add the dashboard list, progress summary, and all required data states.
3. Verify with unit, Supertest, disposable-PostgreSQL API E2E, Chromium UI tests, and manual accessibility review.
4. Resume T014 only after SCRUM-21 provides its task-state update flow; then verify SC-004 and AC3.

## Notes

- Every behavior task is traceable to FR/SC IDs and uses actual repository paths.
- [P] tasks use distinct files and have no unfinished dependency between them.
- No migration or migration-preservation task applies: this foundation reads existing fields only.
- API HTTP integration tests use an injected use case; they are not database-backed. T011 is the real PostgreSQL persistence verification.
- No axe scanner is declared in the E2E package; T015 records manual screen-reader verification rather than claiming an automated scan.
- Do not commit or mark SCRUM-36 complete while T014 remains blocked.
