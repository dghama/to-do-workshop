## Feature specification is authoritative

Read the complete resolved feature specification in `FEATURE_DIR/spec.md` and
treat it as the source of product intent, scope, priorities, assumptions, and
open questions. If it is missing or ambiguous, stop and report that rather than
inferring requirements. Follow the core command's read/write contract; do not
hard-code a repository helper, shell, branch scheme, issue tracker, or
feature-state mechanism.

## Trace tasks to requirements

For each task that implements or verifies behavior, include the relevant
functional requirement, success criterion, or user-story reference in its
description (for example, `FR-001`, `SC-002`, or `US1`). A shared task may
reference multiple items. Keep the core task format and use repository paths.

Every in-scope buildable requirement must have at least one implementation or
verification task, as appropriate. Do not count keyword similarity alone as
evidence of coverage. Include only technical areas and test layers justified
by the plan and repository conventions. Represent unresolved product
decisions as explicit dependencies or blockers rather than implementing an
assumption.

## Make impact and verification actionable

Translate relevant security and ownership decisions into implementation and
verification tasks, including negative access tests when actions or data are
protected. If the access boundary is unresolved, record a decision blocker and
identify the tasks that must wait; do not choose a security policy by default.

For persistence changes, add tasks for migration and existing-data preservation,
recovery considerations, and isolated tests against a real data store when
needed to prove persistence. Explain the scope of mocked tests; do not present
them as cross-layer or database-backed verification.

For affected APIs and interfaces, cover the changed contract, user-visible
outcomes, and relevant error paths. For user-facing changes, plan automated
accessibility checks where practical and manual keyboard and screen-reader
review as required by the consuming project. If a necessary tool or check is
unavailable, record the reason instead of claiming success.

Each behavior or verification task must identify its relevant requirement,
story, or acceptance criterion, a concrete artifact or path, and an observable
result. State actual prerequisites and blockers; mark tasks parallel only when
they touch independent files and have no unfinished dependency on one another.
Apply only relevant guidance and retain the effective verification policy.
