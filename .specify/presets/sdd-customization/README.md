# SDD customization preset

Install this reusable preset from the repository root:

```powershell
specify preset add --dev .\presets\sdd-customization --priority 9
```

The preset adds integration-neutral guidance to the Spec Kit Constitution,
Specify, Clarify, Plan, Tasks, Analyze, Implement, Checklist, and Converge
commands. It replaces the core specification template with the numbered,
Jira-traceable specification structure and appends relevant-area impact and
risk assessments to the plan template. It also appends risk-based task planning
guidance to the tasks template. The specification continues to be generated in
the resolved feature's `spec.md`; existing feature artifacts are not rewritten.
Missing Jira information must be identified rather than invented.

Priority 9 makes the replacement win over the default-priority
Constitution-alignment specification layer. Higher-priority project overrides
or other presets can still change the resolved output. Repository quality
guidance continues to apply through the Constitution and command contributions.

## Lifecycle responsibilities

| Phase        | SDD customization                                                               | Separate responsibility                                                 |
| ------------ | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Constitution | Keep updates focused on durable, evidence-based governance                      | Project-specific principles belong to the consuming repository          |
| Specify      | Elicit outcomes, use cases, source traceability, and relevant UI states         | Repository quality policies and naming rules stay in their own presets  |
| Clarify      | Inspect available sources, preserve decisions, and report blocking ambiguity    | External Jira access remains integration-dependent                      |
| Plan         | Connect design and area-specific impact to requirements and repository evidence | Repository and Constitution checks remain in Constitution-alignment     |
| Tasks        | Map implementation and verification work to stable requirement references       | Dependency and verification rules remain with the effective task policy |
| Analyze      | Verify explicit requirement coverage and preserve read-only behavior            | The core analysis command owns its report structure and severity model  |
| Implement    | Stay within approved scope, pause for product decisions, report deviations      | Branching and lifecycle hooks remain with Git/Jira integrations         |

Constitution-alignment remains responsible for repository-grounded quality
criteria and verification policy. Jira-branching remains responsible for Jira
issue naming and branch conventions. The Git extension remains responsible for
Git commands and lifecycle hooks. These are optional independent integrations;
this preset does not require or configure them.

Plan and Tasks guidance adapts to the feature: it surfaces unknown access and
ownership decisions as blockers, addresses data preservation and isolated
real-store testing for persistence changes, and plans API, UI, and accessibility
verification where relevant. It does not impose a particular product policy,
database, accessibility tool, or test framework on consuming projects.

## Source and generated artifacts

Maintain preset-owned instructions under this directory. Specify composes them
with the selected integration's core commands and renders them as skills when
that integration supports skills. Do not edit the installed copy or generated
skills directly.

Plan, Tasks, Analyze, and Implement each use a focused command contribution
that includes the shared feature-authority rule and only that phase's specific
guidance. Checklist and Converge share `commands/feature-context.md`.

The source preset is separate from the installed copy. To refresh after editing
this source, run:

```powershell
specify preset update sdd-customization --dev .\presets\sdd-customization --priority 9
```

Validate the source manifest and all referenced contribution paths with:

```powershell
python .\scripts\validate-sdd-preset.py
```

Then update the installed preset and inspect the resolved command and template
composition with `specify artifact info template:plan-template --json` and
`specify artifact info template:tasks-template --json`. Confirm that other
installed template layers, including Constitution-alignment when present, are
still visible and not hidden. Rerun Plan or Tasks explicitly to apply the updated
guidance to an existing feature; updating a preset does not rewrite it.
The validation script requires PyYAML, which is also used by the
Spec Kit CLI. If `python` resolves to an unusable Microsoft Store alias, invoke
the script with a working Python executable that has PyYAML installed.
The PowerShell template resolver also needs a working Python with PyYAML. If
`python3` is an unusable Microsoft Store alias, set
`$env:SPECKIT_PYTHON_EXECUTABLE = (Get-Command python).Source` before running
the resolver or a Spec Kit command that uses it.

To migrate an existing installation of the former `spec-customization` preset,
remove that preset and install this one:

```powershell
specify preset remove spec-customization
specify preset add --dev .\presets\sdd-customization --priority 9
```

Preset removal and update regenerate installed and integration artifacts.
Review the resolved command stack and generated skills after migration or a
Spec Kit upgrade. Removal preserves locally modified integration files; when
migrating from the former preset, check generated skills for its legacy
sections and remove only those reviewed sections. Do not force an integration
upgrade without reviewing all managed-file changes.
