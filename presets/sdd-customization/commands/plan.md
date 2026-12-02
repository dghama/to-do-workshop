## Feature specification is authoritative

Read the complete resolved feature specification in `FEATURE_DIR/spec.md` and
treat it as the source of product intent, scope, priorities, assumptions, and
open questions. If it is missing or ambiguous, stop and report that rather than
inferring requirements. Follow the core command's read/write contract; do not
hard-code a repository helper, shell, branch scheme, issue tracker, or
feature-state mechanism.

## Connect design to requirements

Use the appended Feature Impact Assessment in the plan template for relevant
areas only. Classify each included area using its defined options, cite
repository evidence, and connect the impact to specification requirements or
scenarios. Do not mark an area as new or reusable without inspecting the
repository.

Keep product decisions distinct from technical decisions. Record technical
unknowns, alternatives, trade-offs, compatibility impacts, and the repository
evidence that supports the selected design in the appropriate plan sections.
Apply the consuming repository's Constitution and quality policies; do not
repeat or weaken them.

## Plan feature-specific risks

For affected data or actions, identify the trust boundary, intended actors,
ownership, and whether access is protected using documented requirements and
repository evidence. State existing authentication and authorization controls
and their limitations. Do not infer either public access or ownership rules;
record an unresolved product or security decision as a blocker for dependent
work.

For persistence changes, identify schema and contract compatibility, migration
and data-preservation risks, recovery considerations, and an isolated
verification approach. Specify real database-backed verification where it is
needed to prove behavior, rather than treating mocks as proof of persistence.

For API and UI changes, describe affected interfaces, observable user outcomes,
and relevant accessibility verification. Distinguish an automated
accessibility scan from semantic assertions and manual keyboard or screen-reader
checks; identify unavailable tools without claiming they ran. Apply these
sections only where relevant, and do not invent supported platforms or targets.
