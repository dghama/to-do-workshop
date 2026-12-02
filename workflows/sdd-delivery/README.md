# SDD delivery workflow

This Windows PowerShell workflow runs Specify for new features, then Clarify,
Plan, Tasks, Checklist, Analyze, Implement, project validation and an optional
PR. Existing features skip Specify. It requires the project's ratified
constitution and the installed Copilot skills/presets. It does not update the
constitution, create it automatically, deploy, merge, or push.

## Custom agent

Select the repository agent `sdd-delivery` in Copilot to guide you through
starting and reviewing this workflow. The wrapper also selects this agent for
each Copilot command stage using `--agent sdd-delivery`; the stage still invokes
its own installed `/speckit-...` skill. The agent guides review but cannot
approve a gate for you.

This requires the project's Copilot integration in **skills mode**, not
commands mode. The wrapper checks the active integration on every start and
resume. It preserves any existing `SPECKIT_INTEGRATION_COPILOT_EXTRA_ARGS`
permissions but rejects another `--agent` setting to avoid ambiguous dispatch.
These runtime arguments are not stored in a workflow run; set required
permissions again in each shell used to resume it.

## Prerequisites and safety

- Start in your current repository checkout, at its root, with Python and
  PyYAML, Specify CLI 1.4.0, Copilot CLI, Node/corepack, pnpm and Git. The
  workflow must not clone or initialize a repository, create another worktree,
  or start another Copilot project session. Install missing project dependencies
  using the repository's setup guidance.
- For a new feature choose the Jira-style `specs/<key>-<short-name>` path and
  use a description consistent with that Jira key and short name. The existing
  Specify Git hook creates and switches to its branch in the same checkout.
  Preflight requires a clean checkout for new features so uncommitted work is
  not carried across a branch change; preserve it before starting. For an
  existing feature, use its feature branch in that checkout and select its
  existing directory. Do not run competing workflows in the same checkout.
- In the Copilot app, choose the existing-checkout/branch workspace option when
  starting a session if you want to use that checkout. The app can create
  worktrees before this workflow runs; workflow instructions cannot change an
  already-created session's workspace. Switching branches in a shared checkout
  also affects other sessions using it.
- The wrapper disables Spec Kit's automatic Copilot `--yolo` flag. Headless
  Copilot denies operations without explicitly configured permissions; use
  `SPECKIT_INTEGRATION_COPILOT_EXTRA_ARGS` to configure the minimum appropriate
  permissions for your environment. Do not enable all permissions blindly.
  Agent steps can stop for questions or permission failures even if the CLI
  exits successfully. Inspect their output and artifacts at every gate.
- Run state and inputs are stored unencrypted in `.specify/workflows/runs/`,
  which is Git-ignored. Do not put credentials or sensitive information in
  descriptions, inputs or agent output.
- Specify, Clarify, Plan, Tasks and Implement may change files. Plan and Tasks
  may overwrite existing artifacts after the specification review gate. Optional
  commit hooks should not be approved; commit and push are manual. Inspect the
  checkout and all changes before committing.
- Do not approve the analysis gate with critical findings, unanswered product
  or security decisions, or an incomplete checklist without explicitly
  resolving the decision. Agent output is not machine-verified for severity.
  If a feature needs new planning after a gate, start a new run rather than
  assuming completed steps will repeat on resume.

## Start

Example for an existing feature (select `yes` or `no` for actual impacts):

```powershell
.\scripts\sdd-workflow.ps1 -Action start -Feature 'specs\scrum-16-create-task' -WorkflowInput @(
  'mode=existing',
  'description=SCRUM-16 create a task',
  'persistence=yes',
  'ui=yes',
  'base=develop'
)
```

For a new feature use `mode=new` and a nonexistent feature directory. The
base is the intended GitHub PR base branch; verify it with your team. The mode,
feature, impact selections and base are fixed at start. A wrong selection
requires a new run.

## Review and resume

Save the run ID printed by Specify. Check progress with
`specify workflow status <run-id> --json`. A shell failure's detailed output
is in that run's `state.json`; fix the cause before resuming.

After reviewing the currently paused gate, resume it with:

```powershell
.\scripts\sdd-workflow.ps1 -Action resume -RunId '<run-id>' -Verdict approve
```

Use `-Verdict reject` to leave a review gate paused. A failed step can be
retried without `-Verdict`. Completed steps do not rerun. A process interrupted
before its checkpoint can repeat a side effect; inspect state before retrying.
On Windows, a failed state-file write can leave a run marked `running` even
after its process exits; Specify will refuse to resume it. Inspect the worktree
and start a new run rather than editing the state file.
Review the spec and its clarifications, plan, tasks/checklists and analysis,
then implementation and actual validation evidence at the respective gates.
The task-completion check is not a substitute for review.

For persistence impact, implement a root `test:persistence` package script
that proves the feature against the provided `DATABASE_URL`, including
write/read and applicable data-preservation cases. The workflow launches a
fresh local PostgreSQL container with a random password and loopback port,
applies migrations, runs that script, then removes only that container.
Docker must be running; it may pull the PostgreSQL image. It never uses the
development database for this check. Migration validation and mocked
integration tests alone are not proof of persistence. If the workflow process is
forcibly interrupted, inspect Docker for any leftover `sdd-test-` container
and remove only the container belonging to that run.

For UI impact, browser/API tests run; the reviewer must additionally verify
the feature's relevant automated and manual accessibility checks. Lint,
format, typecheck, unit and integration steps always run. Missing tools, failed
checks or missing persistence scripts stop the workflow.

## Pull request

After the validation gate, review and manually commit and push the feature
branch to `origin`. Prepare a PR body using `.github/pull_request_template.md`,
preserving all headings, comments and checklist items, and record exact
validation commands and outcomes. Use a file outside the worktree or an ignored
file. At the PR gate, supply the title and body path with approval:

```powershell
.\scripts\sdd-workflow.ps1 -Action resume -RunId '<run-id>' -Verdict approve -WorkflowInput @(
  'pr_title=Describe the change',
  'pr_body_file=C:\path\to\reviewed-pr-body.md'
)
```

The workflow requires a clean checkout, an already-pushed matching branch,
and an existing remote base. It uses authenticated `gh`, creates no fork or
push, and returns an existing matching open PR instead of creating a duplicate.
PR creation requires GitHub access. Review actual CI results after creation.
Approving a PR gate does not merge the PR.
