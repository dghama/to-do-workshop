# Testing

## Layers

- **Unit:** Jest and React Testing Library cover shared contracts, web navigation, form utilities, page states, and accessible UI states. API unit tests exercise DTO validation, domain use cases, persistence mappers, controllers, presentation, and the generated OpenAPI document without a database.
- **Integration:** Supertest verifies API health/readiness, request IDs, 404 handling, middleware, Swagger UI/OpenAPI routes, and the create-task route against the Express application using injected dependencies instead of a live database.
- **Migration:** A dedicated Jest suite applies the committed Prisma migration and checks that existing task rows survive with their original title and completed values.
- **End-to-end:** Playwright covers API behavior against the real server and browser journeys against the real web app. Browser scenarios mock only the outbound task-creation request with `ApiMock`; API scenarios intentionally call the real API.

## E2E architecture

`tests/e2e` is a layered test project rather than a flat collection of specs:

| Layer                   | Location                        | Responsibility                                                                |
| ----------------------- | ------------------------------- | ----------------------------------------------------------------------------- |
| Configuration           | `config/environment.ts`         | Read API/web URLs, test database URL, and CI flag                             |
| Constants               | `src/constants/`                | HTTP statuses, error codes, headers, UI copy, field labels, and routes        |
| Test data and factories | `src/data/`, `src/factories/`   | Named scenario tables plus request/response/form builders                     |
| Clients                 | `src/clients/`                  | Base URL/request helpers and docs/health/task API clients                     |     | UI objects | `src/pages/`, `src/components/` | Page objects and reusable form/app-shell components |
| Steps and assertions    | `src/steps/`, `src/assertions/` | Named user actions, envelope checks, request IDs, accessibility, and contrast |
| Fixtures and mocks      | `src/fixtures/`, `src/mocks/`   | API-only/browser fixtures and controlled task-creation responses              |
| Utilities and types     | `src/utils/`, `src/types/`      | Typed envelope readers, error lookup, and shared E2E types                    |
| Scenarios               | `specs/api/`, `specs/browser/`  | Thin, declarative tests that compose the layers above                         |

Aliases such as `@fixtures/api-test`, `@pages/create-task.page`, `@steps/index`, and `@assertions/index` replace deep relative imports. `src/fixtures/api-test.ts` does not depend on `page`, so API scenarios never launch a browser; `src/fixtures/test.ts` extends it with browser fixtures.

The suite currently discovers 57 tests across 11 spec files. API scenarios cover liveness/readiness, request-ID propagation, security headers, 404 envelopes, successful creation variants, validation tables, malformed JSON, error codes, the OpenAPI JSON document, and Swagger UI/CSP headers. Browser scenarios cover success with keyboard input, unscheduled and one-sided times, request payloads, loading/disabled states, field-level validation, retry, network failure, malformed responses, navigation, deep links, labels, focus order, and contrast.

## Playwright projects and reporting

```sh
corepack pnpm test:api        # api-smoke project only; no browser
corepack pnpm test:e2e        # chromium project
corepack pnpm test:e2e:all    # both projects
```

The Playwright config always starts its own API and web servers, so a stale build left on the default ports cannot be tested by accident. To deliberately reuse servers you started yourself, set `TODO_E2E_REUSE_SERVERS=1`; CI never reuses servers. Point the suite at another stack with `TODO_E2E_API_BASE_URL`, `TODO_E2E_WEB_BASE_URL`, and `TODO_E2E_DATABASE_URL`.

Allure result files are written to `tests/e2e/allure-results`. Generate and open the HTML report after running tests:

```sh
corepack pnpm allure:report
corepack pnpm allure:open
```

The Allure CLI requires a supported Java runtime in addition to Node.js. Install Chromium for browser tests when necessary:

```sh
corepack pnpm --filter @todo/e2e exec playwright install chromium
```

`.github/workflows/ci.yml` runs `lint`, `unit`, `migration`, `semgrep`, `secret-scan`, and `e2e` jobs. The migration and E2E jobs use disposable PostgreSQL services; the E2E job applies migrations, installs Chromium and Java, runs both Playwright projects, and uploads the Allure HTML report as an artifact. No job deploys the application or uses real staging/production databases.

## Commands

```sh
corepack pnpm lint
corepack pnpm format:check
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test
corepack pnpm test:unit
corepack pnpm test:integration
corepack pnpm test:migration
corepack pnpm test:api
corepack pnpm test:e2e
corepack pnpm test:e2e:all
```

Unit and integration suites use injected dependencies and do not require PostgreSQL. The migration suite and real API task-creation E2E scenarios need a disposable database. Set `TODO_MIGRATION_TEST_DATABASE_URL` for `pnpm test:migration`; jsdom normalizes impossible date/time values, so malformed date/time strings are asserted in shared and API tests rather than browser form tests.
