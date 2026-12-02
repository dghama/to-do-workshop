## Feature-Specific Task Planning

Keep the core checklist format, phases, story labels, and dependency ordering.
Include only areas relevant to the feature and preserve any verification
policy composed with this template. Do not copy the prompts below as tasks.

For each applicable user story, create implementation and verification tasks
with requirement or acceptance references, concrete paths, and observable
outcomes:

- Security and ownership: implement and test the approved access boundary;
  identify unresolved decisions and dependent tasks as blocked.
- Data and migrations: cover schema and contract changes, preservation,
  recovery considerations, and isolated real-store verification where needed.
- API and UI: cover changed interfaces, success and failure outcomes, and
  contract, integration, and critical user journey verification at the
  appropriate layers. Identify mocked dependencies.
- Accessibility: include applicable automated checks and manual keyboard or
  screen-reader review; report unavailable checks and their reasons.

List actual task prerequisites and parallel opportunities. A parallel marker
requires independent files and no unfinished dependency between marked tasks.
Tasks for unresolved product decisions must not imply a chosen outcome.
