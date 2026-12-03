# Feature Specification: View Today's Tasks and Progress

**Feature ID**: SCRUM-36
**Feature Branch**: `feature/scrum-36-today-tasks-progress`
**Parent Issue**: SCRUM-8
**Created**: 2026-12-02
**Status**: Draft
**Source**: https://adghammobelite.atlassian.net/browse/SCRUM-36

---

## 1. Feature Context

### 1.1 Objective

Give a planner a clear view of today's workload and completion progress, so they can understand what remains to be done.

### 1.2 Original User Story

As a planner user, I want to see today’s tasks and progress so that I understand my workload.

### 1.3 Scope

**In Scope**

- Show tasks whose scheduled calendar date is today in the device's local timezone.
- Show completed and remaining task counts and a completion percentage for a non-empty day.
- Refresh the displayed task state and progress after a task is completed or reopened.
- Provide loading, success, empty, and error states, with progress conveyed in text and visually.

**Out of Scope**

- Historical statistics.
- Configurable dashboard widgets.
- Defining new task completion or reopening behavior beyond reflecting its saved state.

### 1.4 Related Work Items

| Jira ID  | Relationship  | Description                                                  |
| -------- | ------------- | ------------------------------------------------------------ |
| SCRUM-8  | Parent        | M05 — Dashboard & Productivity                               |
| SCRUM-16 | Is blocked by | M01-01 — Create a Task; status reported as In Review         |
| SCRUM-21 | Is blocked by | M01-03 — Complete or Reopen a Task; status reported as To Do |

## 2. User Scenarios & Testing

Describe the scenarios necessary to validate the feature.

### US-01: Review today's workload

**Priority**: High

**Description**: A planner opens the dashboard and sees the tasks scheduled for the current device-local date, together with a reconciled summary of completion progress.

**Independent Test**: Provide a mix of today's completed and remaining tasks and tasks scheduled on other dates; open the dashboard and compare its list and summary with the in-scope task set.

**Acceptance Scenarios**

- **Given** tasks are scheduled for today and for other dates, **When** the planner opens the dashboard, **Then** the dashboard lists each task scheduled for today's device-local calendar date exactly once and excludes tasks scheduled for other dates.
- **Given** today's task list contains completed and remaining tasks, **When** the dashboard displays progress, **Then** the completed count, remaining count, and completion percentage agree with the listed tasks.
- **Given** a task scheduled for today is completed or reopened and that change is saved, **When** the dashboard updates, **Then** the task state and progress counts and percentage reflect the saved state.

### Alternative Scenarios

- When there are no tasks scheduled for today's device-local date, show an empty state and do not show a percentage that could be mistaken for progress.
- When every task for today is complete, show all tasks as completed and show 100% completion.

### Error Scenarios

- If loading today's tasks fails, show an error state rather than presenting the failure as an empty day or successful result.
- Provide a retry action when the failed task load can be retried. _(Inferred from the required error state and existing retryable error-state pattern.)_

### Edge Cases

- A task's scheduled date is evaluated as a local calendar date; tasks on either side of the device-local day boundary are included or excluded according to that date.
- Tasks without a scheduled date are not part of today's dated task list. _(Inferred from the requirement to read today's task dates.)_
- The empty state takes precedence over a zero-denominator percentage.
- A completion-state change must not cause a task to be counted as both completed and remaining.

## 3. Functional Requirements

Each requirement must be independently testable and traceable.

| ID     | Requirement                                                                                                                                                          | Source                                           | Classification |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | -------------- |
| FR-001 | The dashboard MUST list only tasks whose scheduled calendar date is the current date in the device's local timezone, with each in-scope task appearing once.         | Jira Description; Business Rules; AC1            | Explicit       |
| FR-002 | For a non-empty today list, the dashboard MUST show completed and remaining counts that reconcile with the listed tasks.                                             | AC1                                              | Explicit       |
| FR-003 | For a non-empty today list, the dashboard MUST show a completion percentage consistent with completed tasks divided by all listed tasks.                             | Jira Description; UI/UX Requirements             | Explicit       |
| FR-004 | When there are no tasks scheduled for today, the dashboard MUST show an empty state and MUST NOT show a misleading completion percentage.                            | AC2; Business Rules                              | Explicit       |
| FR-005 | After a task's completed state is saved as completed or reopened, the dashboard MUST reflect that state and update the counts and percentage when it refreshes.      | AC3                                              | Explicit       |
| FR-006 | The dashboard MUST provide loading, success, empty, and error states for the today-task view.                                                                        | UI/UX Requirements                               | Explicit       |
| FR-007 | The completion progress MUST be communicated with text as well as a visual indicator, and the information MUST remain understandable without relying on color alone. | UI/UX Requirements; Constitution IV              | Explicit       |
| FR-008 | When a task load fails, the dashboard MUST communicate the error and MUST NOT display the failed load as a successful empty result.                                  | UI/UX Requirements; AC2                          | Inferred       |
| FR-009 | The dashboard SHOULD offer a retry action for a recoverable task-load error.                                                                                         | Existing error-state pattern; UI/UX Requirements | Inferred       |

Classification:

- Explicit: Directly specified in Jira or required by the project Constitution.
- Inferred: Necessary interpretation of an explicit requirement or established product behavior.
- Proposed: Additional recommendation requiring approval.

Rules:

- Use MUST for mandatory behavior.
- Use SHOULD only for agreed recommendations.
- Avoid implementation-specific details.
- Do not invent requirements.

## 4. Business Rules & Constraints

### 4.1 Business Rules

| ID     | Rule                                                                                                           | Source                              | Classification |
| ------ | -------------------------------------------------------------------------------------------------------------- | ----------------------------------- | -------------- |
| BR-001 | "Today" is determined using the device's local timezone.                                                       | Jira Business Rules                 | Explicit       |
| BR-002 | A day with zero in-scope tasks is represented by an empty state, not a completion percentage.                  | Jira Business Rules; AC2            | Explicit       |
| BR-003 | Today's tasks are those with a scheduled date equal to the current device-local calendar date.                 | Jira Description; Data Requirements | Inferred       |
| BR-004 | Remaining tasks are the listed tasks that are not completed; completed plus remaining equals the total listed. | AC1; Jira Description               | Inferred       |

### 4.2 Constraints

- Historical statistics and configurable widgets are excluded by Jira.
- SCRUM-36 depends on SCRUM-16 and SCRUM-21; these are linked as blockers in Jira.
- Project accessibility requirements apply to the user-facing interface, including WCAG 2.2 Level AA from Constitution IV.
- The dashboard includes tasks available in the current application context; no user/tenant filter or new authentication behavior is added, as confirmed by the user on 2026-12-02.

## 5. Data Requirements

### 5.1 Entities

**Entity: Task**

| Attribute        | Description                                                              | Required | Constraints                                                                     |
| ---------------- | ------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------- |
| Title            | Identifies a task in the dashboard list.                                 | Yes      | Uses the existing task title.                                                   |
| Scheduled date   | Calendar date used to decide whether a task belongs to today.            | No       | Compared with the current device-local date; tasks without a date are excluded. |
| Completion state | Indicates whether the task contributes to completed or remaining counts. | Yes      | Each listed task contributes to exactly one count.                              |

**Entity: Today progress summary**

| Attribute             | Description                                     | Required                 | Constraints                              |
| --------------------- | ----------------------------------------------- | ------------------------ | ---------------------------------------- |
| Completed count       | Number of listed tasks in completed state.      | Yes for a non-empty list | Must match the listed tasks.             |
| Remaining count       | Number of listed tasks not in completed state.  | Yes for a non-empty list | Must match the listed tasks.             |
| Completion percentage | Proportion of today's tasks that are completed. | Yes for a non-empty list | Not displayed when there are zero tasks. |

### 5.2 Data Validation

- Include a task only when its scheduled date equals today's device-local calendar date.
- Counts and percentage must be derived from the same in-scope list represented by the dashboard.
- A zero-task result must not produce a percentage.
- The percentage display precision is not specified in Jira; displaying a whole percentage rounded to the nearest integer is an unconfirmed assumption.

## 6. User Interface & Interaction Requirements

### 6.1 UI Components

- A dashboard view containing today's task list and a progress summary.
- A task-list empty state.
- Loading and error feedback for the task data.
- A textual and visual completion-progress representation.

### 6.2 UI States

| State             | Expected Behavior                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------- |
| Initial / Loading | Indicate that today's task data is loading; expose the loading status to assistive technology. |
| Success           | Show today's tasks and a reconciled textual and visual progress summary.                       |
| Empty             | Explain that there are no tasks for today; do not show a completion percentage.                |
| Error             | Clearly communicate that today's tasks could not be loaded and offer retry when recoverable.   |

### 6.3 Interaction Rules

- The dashboard uses the device-local calendar date to determine which tasks are shown.
- A saved completion or reopen action must be reflected when the dashboard updates.
- The dashboard is a read view for this feature; changing task completion is not added to scope.

### 6.4 Accessibility

- Structure the dashboard and task list with semantic headings and list semantics.
- Make task names, completion states, and counts available to assistive technology.
- Expose the progress value and its textual equivalent; do not rely on color or a visual-only indicator.
- Loading and error changes must be announced appropriately, with the error state using an alert and retry action operable by keyboard.
- Meet the project's WCAG 2.2 Level AA default target, including keyboard operation, visible focus, and sufficient contrast.

## 7. Quality Requirements

| Category       | Requirement                                                                                         | Source                                   |
| -------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Reliability    | A failed task load is presented as an error, not as a successful empty result.                      | Jira UI/UX Requirements; inferred        |
| Accessibility  | Progress is perceivable in text and visually, and the dashboard follows WCAG 2.2 Level AA.          | Jira UI/UX Requirements; Constitution IV |
| Data integrity | The displayed list, counts, and percentage are reconciled to the same current set of today's tasks. | Jira AC1; AC3                            |

## 8. Success Criteria

| ID     | Criterion                                                                                                                                                                 | Validation Method                                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| SC-001 | Every task dated for today in the device-local timezone appears exactly once, and no task with a different or absent scheduled date appears.                              | Compare dashboard list to a controlled task set covering local-date boundaries and undated tasks. |
| SC-002 | For every non-empty test set, displayed completed plus remaining counts equal the number of listed tasks, and displayed percentage represents completed divided by total. | Assert displayed summary against controlled completed/remaining task sets.                        |
| SC-003 | A zero-task day shows an empty state with no completion percentage.                                                                                                       | Load an empty today-task set and inspect visible content.                                         |
| SC-004 | After completing or reopening a task, the updated state and summary match the new task set when the dashboard updates.                                                    | Change a task's saved state and verify list, counts, and percentage.                              |
| SC-005 | Users can determine progress from text without relying on the visual indicator or color.                                                                                  | Accessibility review with keyboard and assistive-technology checks.                               |

Success criteria must be linked to business objectives or explicitly approved quality targets.

## 9. Assumptions & Open Questions

### 9.1 Assumptions

| ID    | Assumption                                                                                                                 | Rationale                                                                              | Validation Status |
| ----- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------- |
| A-001 | The dashboard summarizes tasks available in the current application context; no additional user or tenant filter is added. | Jira does not define ownership filtering; the user confirmed this scope on 2026-12-02. | Confirmed by user |
| A-002 | A displayed percentage is a whole number rounded to the nearest integer.                                                   | Jira requires a percentage but does not state precision.                               | Unconfirmed       |
| A-003 | Tasks without a scheduled date are excluded from today's list.                                                             | The feature reads tasks by today's task date; an undated task cannot match that date.  | Unconfirmed       |

### 9.2 Open Questions

No product questions remain for the dashboard foundation. The completion/reopen integration remains blocked by SCRUM-21.

### 9.3 Clarifications

- **2026-12-02**: The user confirmed that the dashboard covers all tasks available in the current application context, without adding user/tenant filtering or authentication behavior.
- **2026-12-02**: The user authorized proceeding with the dashboard foundation while SCRUM-21 is pending; SCRUM-36 AC3 integration and verification remain blocked and must not be reported as complete.

## 11. Requirement Traceability

| Jira Source                         | Scenario                       | Requirement            | Validation                 |
| ----------------------------------- | ------------------------------ | ---------------------- | -------------------------- |
| Jira Description; Business Rules    | US-01                          | FR-001, BR-001, BR-003 | SC-001                     |
| AC1                                 | US-01                          | FR-002, FR-003, BR-004 | SC-002                     |
| AC2; Business Rules                 | Empty alternative              | FR-004                 | SC-003                     |
| AC3                                 | US-01                          | FR-005                 | SC-004                     |
| UI/UX Requirements                  | Loading, success, empty, error | FR-006, FR-008, FR-009 | UI-state and failure tests |
| UI/UX Requirements; Constitution IV | US-01                          | FR-007                 | SC-005                     |

Every functional requirement must have a traceable source or an explicit inferred/proposed classification.

## 12. Specification Readiness

**Status**: READY FOR PLANNING

### Validation Checklist

- [x] Original Jira User Story preserved.
- [x] Scope and out-of-scope identified.
- [x] Acceptance criteria covered.
- [x] Functional requirements are testable.
- [x] Requirements have source traceability.
- [x] Inferred and proposed requirements are identified.
- [x] Contradictions are documented.
- [x] Open questions are recorded.
- [x] Relevant quality requirements are covered.
- [x] No unsupported technical implementation decisions.

**Blocking Issues**

- AC3 completion/reopen integration and verification are blocked until SCRUM-21 provides the task-state update flow. This plan covers only the foundation authorized by the user.

**Review Notes**

- Jira priority is High; Jira status was In Progress when inspected.
- Jira links identify SCRUM-16 and SCRUM-21 as blockers.
- The feature remains a Draft specification; no approval status is implied.
- Foundation-only planning and implementation do not complete SCRUM-36 while AC3 is blocked.
