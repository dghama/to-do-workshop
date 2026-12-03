"""Exercise the real Spec Kit gate engine without agent or external write operations."""

import copy
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

import yaml


WORKFLOW = Path(__file__).resolve().parents[1] / "workflows" / "sdd-delivery" / "workflow.yml"


@unittest.skipUnless(shutil.which("specify"), "Specify CLI is required for workflow gate tests")
class WorkflowGates(unittest.TestCase):
    def test_commit_jira_and_pr_choices_pause_and_resume_in_order(self):
        for mode, choice, publish in (("new", "commit", "approve"), ("existing", "skip", "skip")):
            with self.subTest(mode=mode), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                (root / ".specify").mkdir()
                definition = yaml.safe_load(WORKFLOW.read_text(encoding="utf-8"))
                sanitized = copy.deepcopy(definition)

                def sanitize(steps):
                    for step in steps:
                        if step.get("type", "command") in {"command", "prompt", "shell"}:
                            env = step.get("env", {})
                            keep_choice = "SDD_COMMIT_CHOICE" in env
                            identifier = step["id"]
                            step.clear()
                            step.update(id=identifier, type="shell", strict=True)
                            if keep_choice:
                                step["env"] = {"SDD_COMMIT_CHOICE": env["SDD_COMMIT_CHOICE"]}
                                step["run"] = (
                                    "python -c \"import os; "
                                    "assert os.environ['SDD_COMMIT_CHOICE'] in ('commit', 'skip')\""
                                )
                            else:
                                step["run"] = 'python -c "print(123)"'
                        step.pop("show_file", None)
                        for name in ("then", "else"):
                            if name in step:
                                sanitize(step[name])

                sanitize(sanitized["steps"])
                path = root / "workflow.yml"
                path.write_text(yaml.safe_dump(sanitized, sort_keys=False), encoding="utf-8")

                def invoke(*args):
                    process = subprocess.run(
                        [shutil.which("specify"), "workflow", *args, "--json"],
                        cwd=root, text=True, capture_output=True, timeout=60,
                    )
                    self.assertEqual(process.returncode, 0, process.stdout + process.stderr)
                    return json.loads(process.stdout)

                inputs = {
                    "mode": mode, "feature": "specs/scrum-1-example", "description": "Example",
                    "persistence": "yes", "ui": "yes", "base": "develop",
                    "checkpoint_dir": ".specify/workflows/runs/delivery-" + "d" * 32,
                    "jira_subtasks": "yes", "jira_site": "example.atlassian.net", "jira_parent": "SCRUM-1",
                }
                arguments = []
                for name, value in inputs.items():
                    arguments.extend(("-i", f"{name}={value}"))
                result = invoke("run", str(path), *arguments)
                run_id = result["run_id"]
                gates = []
                if mode == "new":
                    gates.append(("commit_specify", "commit_specify", choice))
                gates.extend([
                    ("commit_clarify", "commit_clarify", choice),
                    ("review-spec", "spec_review", "approve"),
                    ("commit_plan", "commit_plan", choice),
                    ("review-plan", "plan_review", "approve"),
                    ("commit_tasks", "commit_tasks", choice),
                    ("approve-jira-subtasks", "jira_approval", publish),
                    ("commit_checklist", "commit_checklist", choice),
                    ("commit_analyze", "commit_analyze", choice),
                    ("review-analysis", "analysis_review", "approve"),
                    ("commit_implementation", "commit_implementation", choice),
                    ("review-validation", "validation_review", "approve"),
                    ("commit_validation", "commit_validation", choice),
                ])
                if publish == "approve":
                    gates.append(("approve-jira-review-status", "jira_status_approval", "approve"))
                gates.append(("approve-pr", "pr_approval", publish))
                for gate, verdict, value in gates:
                    self.assertEqual(result["status"], "paused", result)
                    self.assertEqual(result["current_step_id"], gate, result)
                    if gate in {"commit_clarify", "approve-jira-subtasks", "approve-jira-review-status", "approve-pr"}:
                        rejected = invoke("resume", run_id, "-i", f"{verdict}=reject")
                        self.assertEqual(rejected["current_step_id"], gate, rejected)
                        self.assertEqual(rejected["status"], "paused", rejected)
                    result = invoke("resume", run_id, "-i", f"{verdict}={value}")
                self.assertEqual(result["status"], "completed", result)
                state = json.loads(
                    (root / ".specify" / "workflows" / "runs" / run_id / "state.json").read_text(encoding="utf-8")
                )
                serialized = json.dumps(state)
                if publish == "skip":
                    self.assertNotIn('"publish-jira-subtasks"', serialized)
                    self.assertNotIn('"transition-jira-subtasks"', serialized)
                    self.assertNotIn('"create-pr"', serialized)
                else:
                    self.assertIn('"publish-jira-subtasks"', serialized)
                    self.assertIn('"transition-jira-subtasks"', serialized)
                    self.assertIn('"create-pr"', serialized)


@unittest.skipUnless(shutil.which("powershell") or shutil.which("pwsh"), "PowerShell is required")
class WorkflowWrapper(unittest.TestCase):
    def test_active_gate_verdict_validation_and_environment_restoration(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            scripts = root / "scripts"
            scripts.mkdir()
            for name in ("sdd-workflow.ps1", "sdd_delivery.py"):
                shutil.copyfile(WORKFLOW.parents[2] / "scripts" / name, scripts / name)
            (root / ".github" / "agents").mkdir(parents=True)
            (root / ".github" / "agents" / "sdd-delivery.agent.md").write_text("Agent", encoding="utf-8")
            run_dir = root / ".specify" / "workflows" / "runs" / "example123"
            run_dir.mkdir(parents=True)
            (root / ".specify" / "integration.json").write_text(json.dumps({
                "default_integration": "copilot",
                "integration_settings": {"copilot": {"parsed_options": {"skills": True}}},
            }), encoding="utf-8")
            (run_dir / "inputs.json").write_text(json.dumps({"inputs": {
                "feature": "specs/scrum-1-example",
                "checkpoint_dir": ".specify/workflows/runs/delivery-" + "e" * 32,
            }}), encoding="utf-8")
            command = r"""
$env:SDD_CHECKPOINT_DIR = 'original'
function specify {
    $global:LASTEXITCODE = 0
    if ($args[1] -eq 'status') {
        '{"workflow_id":"sdd-delivery","status":"paused","gate":{"step_id":"commit_plan","options":["commit","skip","reject"]}}'
    } else {
        $args | ConvertTo-Json -Compress | Set-Content -LiteralPath 'args.json'
    }
}
$rejected = $false
try {
    & .\scripts\sdd-workflow.ps1 -Action resume -RunId 'example123' -Verdict approve
} catch {
    $rejected = $_.Exception.Message -like '*active gate accepts*'
}
if (-not $rejected) { throw 'Wrong gate verdict was not rejected.' }
& .\scripts\sdd-workflow.ps1 -Action resume -RunId 'example123' -Verdict commit
if ($env:SDD_CHECKPOINT_DIR -ne 'original') { throw 'Caller environment was not restored.' }
$sent = Get-Content -LiteralPath 'args.json' -Raw | ConvertFrom-Json
if ($sent -notcontains 'commit_plan=commit') { throw 'Commit choice was not routed to the active gate.' }
"""
            process = subprocess.run(
                [shutil.which("powershell") or shutil.which("pwsh"), "-NoProfile", "-NonInteractive",
                 "-Command", command], cwd=root, text=True, capture_output=True, timeout=30,
            )
            self.assertEqual(process.returncode, 0, process.stdout + process.stderr)


if __name__ == "__main__":
    unittest.main()
