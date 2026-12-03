# Data Model: View Today's Tasks and Progress

## Persisted Task

The feature reads the existing task record; it introduces no persisted fields.

| Field           | Type                       | Use in feature                                      | Validation and behavior                                           |
| --------------- | -------------------------- | --------------------------------------------------- | ----------------------------------------------------------------- |
| `id`            | UUID                       | Stable identity for list entries                    | Existing Task contract.                                           |
| `title`         | String                     | Visible task name                                   | Existing Task contract.                                           |
| `scheduledDate` | Nullable local date string | Selects the tasks for a requested device-local date | Existing `YYYY-MM-DD` value; null is excluded from a dated query. |
| `completed`     | Boolean                    | Classifies the task as completed or remaining       | Existing persisted state; dashboard does not mutate it.           |

The API response retains the other existing Task fields through the shared Task schema. No schema migration, default change, backfill, or data deletion is required.

## Derived Today Progress

| Value      | Derivation                                          | Constraint                                                                                                |
| ---------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Total      | Number of returned tasks                            | The same task set shown in the list.                                                                      |
| Completed  | Number of returned tasks where `completed` is true  | Each task counted once.                                                                                   |
| Remaining  | Number of returned tasks where `completed` is false | `completed + remaining = total`.                                                                          |
| Percentage | `completed / total * 100`                           | Display only when total is greater than zero; whole-number rounding is an unconfirmed product assumption. |

The summary is derived from one date-filtered response, not stored separately.

## Dashboard Query State

- **Loading**: Request is pending; expose a polite status.
- **Success with tasks**: Render returned tasks and derived summary.
- **Success with no tasks**: Render empty state and omit the percentage/progress value.
- **Error**: Render the safe error state with retry when recoverable.

## Deferred State-Change Integration

The task's `completed` value is read and displayed. Completion/reopen state transitions and their query invalidation are not implemented in this foundation because the SCRUM-21 dependency is still To Do. AC3 remains blocked until that dependency is delivered.
