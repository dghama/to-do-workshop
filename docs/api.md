# API conventions

The API is versioned under `/api/v1`. The current endpoints are:

| Method | Path                                     | Purpose                                     |
| ------ | ---------------------------------------- | ------------------------------------------- |
| `GET`  | `/api/v1/health`                         | Process liveness                            |
| `GET`  | `/api/v1/health/ready`                   | Database readiness                          |
| `POST` | `/api/v1/tasks`                          | Create a scheduled or unscheduled task      |
| `GET`  | `/api/v1/tasks?scheduledDate=YYYY-MM-DD` | List tasks for a device-local calendar date |
| `GET`  | `/api/v1/docs`                           | Interactive Swagger UI                      |
| `GET`  | `/api/v1/docs/openapi.json`              | Machine-readable OpenAPI document           |

## API documentation

Swagger UI is served at `/api/v1/docs` and the generated OpenAPI 3.0.3 document is served at `/api/v1/docs/openapi.json`. The document is built at runtime from the same shared Zod schemas that validate requests and responses, so it stays aligned with the API contract without a separate hand-maintained definition. The checked-in `specs/scrum-16-create-task/contracts/create-task.openapi.yaml` remains the SCRUM-16 3.1.0 specification artifact; the live URL is the authoritative machine-readable document for the running API.

Documentation is enabled by default unless `NODE_ENV=production`. Override it with `API_DOCS_ENABLED=true`, `1`, `false`, or `0`. The docs router is mounted before the versioned-route rate limiter and uses a docs-scoped Helmet content security policy that permits the inline style block emitted by Swagger UI while keeping scripts limited to `'self'`.

## Create task

`POST /api/v1/tasks` accepts:

```json
{
  "title": "Plan release",
  "description": "Coordinate the launch",
  "scheduledDate": "2026-11-27",
  "startTime": "09:30",
  "endTime": "10:30"
}
```

`title` is required after trimming and may contain at most 240 characters. `description`, `scheduledDate`, `startTime`, and `endTime` are optional and may be `null`. Dates use local calendar `YYYY-MM-DD`; times use local wall-clock `HH:mm`. When both times are supplied, `endTime` must be later than `startTime`. A task may be unscheduled, and one-sided times are preserved without forcing a schedule.

A successful response is `201` with the created task in the standard envelope:

```json
{
  "data": {
    "id": "36a5d752-d4f9-4c8d-8632-88d875abce50",
    "title": "Plan release",
    "description": "Coordinate the launch",
    "scheduledDate": "2026-11-27",
    "startTime": "09:30",
    "endTime": "10:30",
    "completed": false,
    "createdAt": "2026-11-26T12:00:00.000Z",
    "updatedAt": "2026-11-26T12:00:00.000Z"
  }
}
```

Created tasks always begin with `completed: false`. The layered flow keeps handlers thin: presentation validators parse `CreateTaskDto`, the controller delegates to the injected `CreateTaskUseCase`, the use case creates a `TaskEntity` (invariants, normalization, ID and timestamps) and calls the `TaskRepository` port, the Prisma adapter maps the entity to storage, and the controller validates the returned snapshot with `CreateTaskResponseSchema` before `sendSuccess` wraps it.

## List tasks by scheduled date

`GET /api/v1/tasks` requires a `scheduledDate` query parameter in valid `YYYY-MM-DD` calendar-date form. The dashboard derives this value from the device's local calendar fields; the API returns only tasks whose stored `scheduledDate` exactly matches it. Tasks scheduled on another date and tasks without a scheduled date are excluded. The response is `200` with `{ "data": [] }` when no tasks match, or the matching task records in the same envelope.

Missing or invalid dates return `400` with the `INVALID_REQUEST_QUERY` error code. Server failures return the standard safe `500` envelope. The API does not calculate the device's current date; callers provide it explicitly.

## Envelopes and errors

Successful JSON responses use `{ "data": ... }`. Errors use `{ "error": { "code": "...", "message": "...", "requestId": "...", "details": [...] } }`; `details` contains field paths and messages for request validation errors.

| Code                    | Status | Meaning                                        |
| ----------------------- | ------ | ---------------------------------------------- |
| `NOT_FOUND`             | 404    | No API route matched the request               |
| `RATE_LIMITED`          | 429    | The configured request limit was exceeded      |
| `INVALID_JSON`          | 400    | The body could not be parsed as JSON           |
| `INVALID_REQUEST_BODY`  | 400    | The body failed shared Zod validation          |
| `INVALID_REQUEST_QUERY` | 400    | A query parameter failed shared Zod validation |
| `INTERNAL_SERVER_ERROR` | 500    | An unexpected error occurred                   |
| `DATABASE_UNAVAILABLE`  | 503    | Readiness could not reach PostgreSQL           |

A validated incoming `X-Request-Id` is echoed in the response and included in logs and error envelopes. Otherwise the API generates one. The API limits JSON request bodies to 1 MiB and applies the configured web origin, Helmet security headers, and rate limiting to versioned routes. Internal exception details are never returned.

The JSON parser accepts any syntactically valid JSON value. A literal `null` or a primitive therefore reaches Zod and returns `INVALID_REQUEST_BODY`; only values that cannot be parsed at all return `INVALID_JSON`.

Shared Zod schemas in `packages/shared` are the single source of truth for request and response contracts. Keep cross-cutting behavior in `apps/api/src/{docs,middleware}`, feature code in `apps/api/src/modules/{health,tasks}`, and composition/dependency injection in `apps/api/src/app.ts`.
