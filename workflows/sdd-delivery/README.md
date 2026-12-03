# SDD delivery workflow

This Windows PowerShell workflow runs Specify for new features, then Clarify,
Plan, Tasks, Checklist, Analyze, Implement, project validation and an optional
PR, with explicit commit-or-skip checkpoints after each stage. It can preview
and publish one Jira subtask per generated task phase. Existing features skip
Specify. It requires the project's ratified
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
  commit hooks remain disabled. Only the dedicated checkpoint helper commits
  after your explicit choice; push remains manual. Inspect the actual diff,
  checkout and proposed paths before approving a commit.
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
  'base=develop',
  'jira_subtasks=yes',
  'jira_site=your-site.atlassian.net',
  'jira_parent=SCRUM-16'
)
```

For a new feature use `mode=new` and a nonexistent feature directory. The
base is the intended GitHub PR base branch; verify it with your team. The mode,
feature, impact selections and base are fixed at start. A wrong selection
requires a new run. Use your actual Jira site. Set `jira_subtasks=no` to omit
Jira publishing; it defaults to `no` for non-Jira/manual workflows. The agent
should offer this selection when starting a Jira-backed feature.

## Commit checkpoints

Specify, Clarify, Plan, Tasks, Checklist, Analyze, Implement and the reviewed
validation stage each produce a suggested message and explicit path list.
Choose `commit`, `skip` or `reject` at the active checkpoint:

```powershell
.\scripts\sdd-workflow.ps1 -Action resume -RunId '<run-id>' -Verdict commit
# Or preserve changes and proceed:
.\scripts\sdd-workflow.ps1 -Action resume -RunId '<run-id>' -Verdict skip
```

The helper excludes paths already dirty at workflow preflight, preserves
unrelated staged changes, includes pending scoped work from earlier skipped
checkpoints, checks branch/HEAD and file freshness, and commits only the reviewed
paths with the Copilot co-author trailer. It does not stash, reset, amend,
switch branches, force push or create empty commits. Inspect the path exclusions:
pre-existing dirty files require a separate manual decision, even if a stage
also modified them. New concurrent edits cannot be attributed automatically;
review every proposed path. A commit before validation does not claim tests pass.

If a proposed file or HEAD changes after review, automatic commit fails. Do not
silently regenerate a proposal under the old approval: review the new diff and
start a new existing-feature run, or handle the commit manually. A retry after
Git already created the exact checkpoint commit detects its unique trailer
instead of creating a duplicate.

## Jira phase subtasks

After Tasks and its commit checkpoint, enabled Jira publishing builds a local
manifest from every nonempty `## Phase N:` section. It preserves task IDs,
scope, dependencies and verification text. The `sdd-jira-phase-subtasks` skill
verifies the exact related parent, project subtask type, required create fields
and all existing children, then presents a preview. At `approve-jira-subtasks`,
choose `approve`, `skip` or `reject`. No Jira writes happen in preview mode.

Use the related story/task (for example SCRUM-16), not its epic parent. The
selected feature key must match that parent. The skill does not invent
assignees, priorities, estimates or statuses, nor create dependency links.
It reuses exact marker-matched subtasks without editing them. Ambiguous matches,
content drift, missing metadata and authentication failures stop publication.
Changed tasks require a new preview and new approval.

Preview, review and partial mapping receipts live in the wrapper's ignored
checkpoint directory under `.specify/workflows/runs/delivery-<id>/`. Publishing
records each verified child immediately. After an uncertain response, it
reconciles live Jira before retrying; it never blindly creates another issue.
Do not run concurrent publishers for the same parent: Jira does not enforce
marker uniqueness. External writes cannot be rolled back transactionally.
Atlassian access and minimal user-configured MCP permissions are required in
the Copilot CLI used by Specify; an app-only connection is not proof that this
CLI can access Jira. The local manifest can be generated without Jira access.

### Move implemented subtasks to In Review

When Jira phase publishing was approved, the workflow offers a separate status
preview after implementation, required validation, the validation review and
the final commit checkpoint. Every phase task must be checked. Only checkbox
completion changes are allowed since the creation preview; changed scope or
incomplete mappings block status updates.

The skill verifies mapped children and discovers each issue's available
transitions to **In Review**. At `approve-jira-review-status`, choose `approve`,
`skip` or `reject`. Creation approval never grants status-change approval.
Already-In-Review issues are verified no-ops; terminal issues, missing direct
transitions, ambiguous targets and required-field decisions stop the operation.
It never updates the parent ticket, forces an intermediate transition, or
marks work Done. Partial receipts allow retry by reading live status first.
Your Jira workflow must actually provide the In Review destination.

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
The wrapper checks that your verdict belongs to the active gate. Review
approval never grants approval for a later commit, Jira write or PR.
Runs created with the older workflow definition retain that definition; start
a new existing-feature run to use the new checkpoints rather than resuming an
old run.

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

After the validation review and final commit-or-skip checkpoint, a dedicated
Copilot prompt proposes a title, template-based body and readiness summary.
It must preserve all template headings, comments and checklist items and
record exact validation commands and outcomes, including checks not run.
The proposal is stored in the ignored checkpoint directory and displayed at
the PR gate; preparation never creates a PR.

Review it, manually commit any excluded changes if appropriate, and push the
feature branch to `origin`. Choose `approve` to create the proposed PR,
`skip` to finish without a PR, or `reject` to remain paused:

```powershell
.\scripts\sdd-workflow.ps1 -Action resume -RunId '<run-id>' -Verdict approve
```

You may instead supply an explicitly reviewed title and body file at approval:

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
