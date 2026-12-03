# Phase 0 Research: View Today's Tasks and Progress

## Device-local date and task filtering

- **Decision**: The browser derives the current date from local calendar fields and sends it as `YYYY-MM-DD`; the API validates that value and filters persisted tasks by exact `scheduledDate`.
- **Rationale**: Jira defines "today" in the device timezone. `LocalDateSchema` and `Task.scheduledDate` already represent calendar dates without timezone conversion. The API server's timezone must not determine the planner's day.
- **Alternatives considered**: Deriving "today" on the server was rejected because the server timezone may differ from the device. Fetching every task and filtering in the browser was rejected because it transfers records outside the requested day and duplicates the filter.
- **Boundary behavior**: Tasks without a scheduled date do not match the query. A missing or invalid date query is a client error; it must not be interpreted as an empty successful result.

## API layering and query validation

- **Decision**: Add the list operation through the existing tasks module layers: query validator, controller, application use case, repository port and Prisma adapter.
- **Rationale**: The repository documents `presentation → application → domain`, with infrastructure implementing application ports. Existing create-task code follows this shape.
- **Alternatives considered**: Calling Prisma directly from the route or web application was rejected because it bypasses the repository boundary and shared HTTP contract.
- **Contract**: `GET /api/v1/tasks?scheduledDate=YYYY-MM-DD` returns the standard `{ data: Task[] }` envelope. Share the query/list schemas and extend the live OpenAPI document from those schemas. Add `INVALID_REQUEST_QUERY` rather than reporting a query validation error as `INVALID_REQUEST_BODY`.

## Summary derivation and dashboard states

- **Decision**: The dashboard uses one date-keyed React Query result for the task list and derives completed count, remaining count and percentage from that same result.
- **Rationale**: `apps/web/src/app/providers.tsx` already configures React Query, while the specification requires the visible list and counts to reconcile. One result avoids separate aggregate and list responses drifting apart.
- **Alternatives considered**: A separate aggregate endpoint was rejected for this single-view feature; it would duplicate the list's source data and require extra contract behavior. A percentage is omitted for an empty result.
- **Freshness**: Use a query-local `staleTime: 0` so opening the dashboard revalidates after a task is created or the user returns to the view; do not change the provider-wide 30-second default. This does not implement live completion/reopen refresh while the dashboard remains open.
- **UI patterns**: Reuse `LoadingState` and `ErrorState`, including its retry callback. Keep successful empty results distinct from request failures.

## Progress accessibility

- **Decision**: Pair visible text for completed/remaining counts and percentage with a semantic progress indicator. Keep task names and completion states in semantic list content.
- **Rationale**: Jira explicitly requires text and visual progress; Constitution IV sets WCAG 2.2 Level AA. The current E2E suite has keyboard and contrast assertions, and the task UI uses status/alert patterns.
- **Alternatives considered**: A color-only bar or unlabeled visual gauge was rejected because progress must remain understandable without color and to assistive technology.
- **Tooling**: The current E2E package does not declare axe-core or an equivalent scanner. Add semantic assertions and use existing keyboard/contrast checks; manual screen-reader review remains a human check.

## Persistence, access scope, and migrations

- **Decision**: Read the existing `Task.scheduledDate` and `Task.completed` values; make no schema or migration change. Use all tasks available in the existing application context, with no new authentication or owner filter.
- **Rationale**: The Prisma model already contains the required fields. The user explicitly confirmed application-context scope. The current API has no authentication/authorization or owner field, so adding a new access model would exceed this story.
- **Alternatives considered**: Adding task ownership, accounts, or auth was rejected because it is not in SCRUM-36 and would change ownership/security behavior. A schema migration was rejected because no new persisted data is required.
- **Verification**: Use an isolated disposable PostgreSQL-backed API E2E test to prove the Prisma filter. In-memory repository tests are useful for application behavior but are not evidence of persistence behavior.

## Completion/reopen integration blocker

- **Decision**: Do not add completion or reopen behavior as part of this foundation. Defer the cache invalidation/refetch integration and AC3 verification until SCRUM-21 is implemented.
- **Rationale**: Jira lists SCRUM-21 as a blocker and currently To Do. Repository evidence shows task creation only, with no task update route or completion UI. The user authorized proceeding with the foundation and explicitly accepted AC3 as blocked.
- **Alternatives considered**: Inventing a completion mutation or assuming a future contract was rejected as out of scope and unsupported by repository evidence.
- **Status**: SCRUM-36 remains incomplete until AC3 is integrated and verified.
