## Feature Impact Assessment

List only areas relevant to this feature. Base each classification on
repository evidence and link it to affected requirements where possible.

Use one classification per included area:

- **New**: Introduces a capability or validation layer that does not exist.
- **Existing functionality**: Changes or extends an existing capability.
- **Reuse implementation**: Uses an existing capability without changing it.
- **No changes**: The area is relevant but unaffected.

| Area          | Classification   | Repository evidence and affected requirements | Validation                       |
| ------------- | ---------------- | --------------------------------------------- | -------------------------------- |
| Database      | <Classification> | <Evidence and FR-/SC-/scenario references>    | <Check or reason not applicable> |
| Backend / API | <Classification> | <Evidence and FR-/SC-/scenario references>    | <Check or reason not applicable> |
| Frontend / UI | <Classification> | <Evidence and FR-/SC-/scenario references>    | <Check or reason not applicable> |
| CI/CD         | <Classification> | <Evidence and FR-/SC-/scenario references>    | <Check or reason not applicable> |
| Unit testing  | <Classification> | <Evidence and FR-/SC-/scenario references>    | <Check or reason not applicable> |
| E2E testing   | <Classification> | <Evidence and FR-/SC-/scenario references>    | <Check or reason not applicable> |

Remove rows that are unrelated to the feature. Do not add a new tool, pipeline,
or test layer solely to fill in this assessment.

## Feature Risk and Verification Decisions

For relevant areas, record evidence, affected requirements, decisions and
unresolved blockers. Omit an area if it is unrelated to the feature.

| Area                   | Decisions and evidence                                          | Verification or blocker                             |
| ---------------------- | --------------------------------------------------------------- | --------------------------------------------------- |
| Security and ownership | <Actors, trust boundary, ownership, access controls and source> | <Allowed/denied checks or unresolved decision>      |
| Data and migration     | <Persistence, compatibility, preservation and recovery>         | <Isolated real-store and migration checks>          |
| API / UI               | <Affected contracts, screens and observable outcomes>           | <Contract, integration and journey checks>          |
| Accessibility          | <Relevant interactions, support targets and available tools>    | <Automated and manual checks or reason unavailable> |
