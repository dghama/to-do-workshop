# Quickstart Validation: Create a Task

## Primitives

- Start from the repository root.
- Use the existing environment setup and isolated database documented in `README.md` and `docs/development.md`.
- Apply migrations explicitly; do not rely on application startup to change the schema.

## Validation commands

```sh
corepack pnpm lint
corepack pnpm format:check
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test
corepack pnpm test:api
corepack pnpm test:e2e
corepack pnpm test:e2e:all
```

`test:api` runs the API-only Playwright project; `test:e2e` runs Chromium; `test:e2e:all` runs both. Playwright starts the API and web servers when needed, but the task-creation API scenarios still require a reachable PostgreSQL database.

Run migration and database validation with the repository's isolated test database:

```sh
corepack pnpm db:generate
corepack pnpm db:migrate
```

For the migration data-preservation check, set `TODO_MIGRATION_TEST_DATABASE_URL` to a disposable
PostgreSQL database, then run:

```sh
corepack pnpm test:migration
```

## Observable scenarios

1. **Unscheduled task**
   - Enter a nonblank title and save with no date or times.
   - Expect HTTP 201, `completed=false`, and a task visible in the unscheduled view.

2. **Dated task**
   - Enter a title, optional description, and scheduled date.
   - Save and verify the task appears on the selected date.

3. **Optional one-sided times**
   - Submit a start-only or end-only time.
   - With no date, keep the task unscheduled and preserve the entered time.
   - With a date, preserve the entered time on that date.

4. **Blank title**
   - Submit whitespace as the title.
   - Expect no task creation and an accessible title-field error.

5. **Invalid paired times**
   - Submit equal times or an end earlier than start.
   - Expect no task creation and an accessible time error.

6. **Save failure**
   - Force the save to fail in integration or browser test setup.
   - Expect no created task, no false success state, and an actionable error.

7. **Loading and disabled**
   - While save is in progress, verify visible loading feedback and disabled repeated submission.

8. **Accessibility**
   - Complete the journey using keyboard navigation.
   - Verify labels, visible focus, field error associations, status announcements, contrast, and layout behavior.

9. **API documentation**
   - Open `/api/v1/docs` and confirm the versioned health and task routes render in Swagger UI.
   - Request `/api/v1/docs/openapi.json` and confirm it is an OpenAPI 3.0.3 document generated from shared schemas.
   - Verify `API_DOCS_ENABLED=false` disables both paths and that production defaults them off unless explicitly enabled.

## Contract references

- [Live Swagger UI](http://localhost:3000/api/v1/docs) and [live OpenAPI JSON](http://localhost:3000/api/v1/docs/openapi.json)
- [Create task API contract](contracts/create-task.openapi.yaml)
- [Task data model](data-model.md)
- [SCRUM-16 specification](spec.md)
