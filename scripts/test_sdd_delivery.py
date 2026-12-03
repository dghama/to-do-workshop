import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace

import sdd_delivery
import sdd_jira_subtasks


class DeliveryChecks(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name).resolve()
        (self.root / ".specify" / "memory").mkdir(parents=True)
        (self.root / ".specify" / "memory" / "constitution.md").write_text("Rules", encoding="utf-8")
        self.feature = self.root / "specs" / "scrum-1-example"
        self.feature.mkdir(parents=True)
        (self.feature / "spec.md").write_text("Specification", encoding="utf-8")
        self.root_patch = patch.object(sdd_delivery, "ROOT", self.root)
        self.root_patch.start()
        self.addCleanup(self.root_patch.stop)

    def test_preflight_validates_explicit_feature_and_mode(self):
        env = {
            "SDD_FEATURE": "specs/scrum-1-example",
            "SPECIFY_FEATURE_DIRECTORY": "specs/scrum-1-example",
            "SDD_MODE": "existing",
        }
        git = SimpleNamespace(stdout=str(self.root))
        with patch.dict(os.environ, env), patch("pathlib.Path.cwd", return_value=self.root), \
                patch.object(sdd_delivery, "run", return_value=git):
            sdd_delivery.preflight()
            os.environ["SDD_MODE"] = "new"
            with self.assertRaisesRegex(ValueError, "already exists"):
                sdd_delivery.preflight()
            os.environ["SDD_FEATURE"] = "specs/../outside"
            with self.assertRaisesRegex(ValueError, "Feature must"):
                sdd_delivery.preflight()

    def test_preflight_rejects_another_checkout_and_dirty_new_feature(self):
        env = {
            "SDD_FEATURE": "specs/scrum-2-new",
            "SPECIFY_FEATURE_DIRECTORY": "specs/scrum-2-new",
            "SDD_MODE": "new",
        }
        with patch.dict(os.environ, env), patch("pathlib.Path.cwd", return_value=self.root):
            with patch.object(sdd_delivery, "run", return_value=SimpleNamespace(stdout=str(self.root.parent))):
                with self.assertRaisesRegex(ValueError, "current repository checkout"):
                    sdd_delivery.preflight()
            results = [SimpleNamespace(stdout=str(self.root)), SimpleNamespace(stdout=" M important.txt\n")]
            with patch.object(sdd_delivery, "run", side_effect=results):
                with self.assertRaisesRegex(ValueError, "clean checkout"):
                    sdd_delivery.preflight()
            results = [SimpleNamespace(stdout=str(self.root)), SimpleNamespace(stdout="")]
            with patch.object(sdd_delivery, "run", side_effect=results):
                sdd_delivery.preflight()

    def test_existing_delivery_rejects_base_branch_before_writing_state(self):
        env = {
            "SDD_FEATURE": "specs/scrum-1-example",
            "SPECIFY_FEATURE_DIRECTORY": "specs/scrum-1-example",
            "SDD_MODE": "existing",
            "SDD_CHECKPOINT_DIR": ".specify/workflows/runs/delivery-" + "f" * 32,
        }
        results = [SimpleNamespace(stdout=str(self.root)), SimpleNamespace(stdout="main")]
        with patch.dict(os.environ, env), patch("pathlib.Path.cwd", return_value=self.root), \
                patch.object(sdd_delivery, "run", side_effect=results):
            with self.assertRaisesRegex(ValueError, "feature branch before"):
                sdd_delivery.preflight()
        self.assertFalse((self.root / ".specify" / "workflows" / "runs").exists())

    def test_completion_fails_for_unchecked_or_missing_tasks(self):
        env = {"SPECIFY_FEATURE_DIRECTORY": "specs/scrum-1-example"}
        path = self.feature / "tasks.md"
        with patch.dict(os.environ, env):
            path.write_text("- [x] T001 Done\n- [ ] T002 Pending\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "incomplete"):
                sdd_delivery.check_artifact("completion")
            path.write_text("- [x] T001 Done\n- [X] T002 Done\n", encoding="utf-8")
            sdd_delivery.check_artifact("completion")
            path.write_text("No tasks\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "missing or incomplete"):
                sdd_delivery.check_artifact("completion")

    def test_persistence_requires_real_test_entry_before_starting_docker(self):
        (self.root / "package.json").write_text(json.dumps({"scripts": {}}), encoding="utf-8")
        with patch.object(sdd_delivery, "run") as run:
            with self.assertRaisesRegex(ValueError, "test:persistence"):
                sdd_delivery.persistence()
            run.assert_not_called()

    def test_persistence_uses_isolated_database_and_cleans_up_on_test_failure(self):
        manifest = {"scripts": {"test:persistence": "some-real-test"}}
        (self.root / "package.json").write_text(json.dumps(manifest), encoding="utf-8")
        calls = []

        def fake_run(*args, **kwargs):
            calls.append((args, kwargs))
            if args[:2] == ("docker", "run"):
                return SimpleNamespace(stdout="a" * 64)
            if args[:2] == ("docker", "port"):
                return SimpleNamespace(stdout="127.0.0.1:23456\n")
            if args[:4] == ("corepack", "pnpm", "run", "test:persistence"):
                raise ValueError("test failed")
            return SimpleNamespace(stdout="")

        with patch.object(sdd_delivery, "run", side_effect=fake_run):
            with patch.object(sdd_delivery.subprocess, "run", return_value=SimpleNamespace(returncode=0)):
                with self.assertRaisesRegex(ValueError, "test failed"):
                    sdd_delivery.persistence()

        migration = next(kwargs for args, kwargs in calls if args[:3] == ("corepack", "pnpm", "db:migrate"))
        self.assertIn("@127.0.0.1:23456/sdd", migration["env"]["DATABASE_URL"])
        self.assertEqual(calls[-1][0], ("docker", "rm", "--force", "a" * 64))

    def test_pr_template_structure_must_be_preserved(self):
        template = "## Summary\n<!-- Explain -->\n## Validation\n- [ ] Tests pass\n"
        sdd_delivery.validate_body(template, "## Summary\n<!-- Explain -->\nDone\n## Validation\n- [x] Tests pass\n")
        with self.assertRaisesRegex(ValueError, "preserve"):
            sdd_delivery.validate_body(template, "## Summary\nDone\n## Validation\n")

    def test_pr_needs_explicit_inputs_before_running_external_commands(self):
        with patch.dict(os.environ, {"SDD_PR_BASE": "", "SDD_PR_TITLE": "", "SDD_PR_BODY_FILE": ""}):
            with patch.object(sdd_delivery, "run") as run:
                with self.assertRaisesRegex(ValueError, "must be supplied"):
                    sdd_delivery.create_pr()
                run.assert_not_called()

    def test_agent_args_preserve_permissions_and_reject_agent_overrides(self):
        env = {"SPECKIT_INTEGRATION_COPILOT_EXTRA_ARGS": '--allow-tool "shell(git:*)"'}
        with patch.dict(os.environ, env):
            self.assertEqual(
                sdd_delivery.copilot_agent_args(),
                '--agent sdd-delivery --allow-tool "shell(git:*)"',
            )
            for value in ("--agent other", "--agent=other", '--allow-tool "unclosed'):
                os.environ["SPECKIT_INTEGRATION_COPILOT_EXTRA_ARGS"] = value
                with self.assertRaises(ValueError):
                    sdd_delivery.copilot_agent_args()

    def test_existing_pr_is_returned_without_creating_another(self):
        body = self.root / "body.md"
        body.write_text("## Summary\n", encoding="utf-8")
        template = self.root / ".github"
        template.mkdir()
        (template / "pull_request_template.md").write_text("## Summary\n", encoding="utf-8")
        outputs = iter([
            "", "feature/scrum-1-example", "", "abc123",
            "abc123\trefs/heads/feature/scrum-1-example",
            "def456\trefs/heads/develop",
            '{"nameWithOwner":"owner/repo","url":"https://github.com/owner/repo"}',
            '[{"url":"https://github.com/owner/repo/pull/12"}]',
        ])
        calls = []

        def fake_run(*args, **kwargs):
            calls.append(args)
            return type("Result", (), {"stdout": next(outputs)})()

        env = {
            "SDD_PR_BASE": "develop", "SDD_PR_TITLE": "Example",
            "SDD_PR_BODY_FILE": str(body),
        }
        with patch.dict(os.environ, env), patch.object(sdd_delivery, "run", side_effect=fake_run):
            sdd_delivery.create_pr()
        self.assertFalse(any(args[:3] == ("gh", "pr", "create") for args in calls))

    def test_checkpoint_commit_preserves_unrelated_staging_and_replays_safely(self):
        sdd_delivery.run("git", "init", "--quiet")
        sdd_delivery.run("git", "config", "user.name", "Test")
        sdd_delivery.run("git", "config", "user.email", "test@example.invalid")
        sdd_delivery.run("git", "checkout", "-q", "-b", "feature/example")
        (self.root / ".gitignore").write_text(".specify/workflows/runs/\n", encoding="utf-8")
        unrelated = self.root / "unrelated.txt"
        unrelated.write_text("Original", encoding="utf-8")
        sdd_delivery.run("git", "add", ".")
        sdd_delivery.run("git", "commit", "-q", "-m", "Initial")
        unrelated.write_text("User's staged change", encoding="utf-8")
        sdd_delivery.run("git", "add", "unrelated.txt")
        env = {
            "SDD_CHECKPOINT_DIR": ".specify/workflows/runs/delivery-" + "a" * 32,
            "SPECIFY_FEATURE_DIRECTORY": "specs/scrum-1-example",
            "SDD_FEATURE": "specs/scrum-1-example", "SDD_MODE": "existing",
            "SDD_COMMIT_CHOICE": "commit",
        }
        with patch.dict(os.environ, env), patch("pathlib.Path.cwd", return_value=self.root):
            sdd_delivery.preflight()
            (self.feature / "spec.md").write_text("Updated specification", encoding="utf-8")
            sdd_delivery.propose_commit("specify")
            sdd_delivery.commit_checkpoint("specify")
            first = sdd_delivery.run("git", "rev-parse", "HEAD", capture=True).stdout
            sdd_delivery.commit_checkpoint("specify")
            self.assertEqual(first, sdd_delivery.run("git", "rev-parse", "HEAD", capture=True).stdout)
            staged = sdd_delivery.run("git", "diff", "--cached", "--name-only", capture=True).stdout
            self.assertEqual(staged.strip(), "unrelated.txt")
            committed = sdd_delivery.run("git", "show", "--format=", "--name-only", "HEAD", capture=True).stdout
            self.assertEqual(committed.strip(), "specs/scrum-1-example/spec.md")
            (self.feature / "spec.md").write_text("New change", encoding="utf-8")
            sdd_delivery.propose_commit("clarify")
            (self.feature / "spec.md").write_text("Changed after approval", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "changed after review"):
                sdd_delivery.commit_checkpoint("clarify")
            os.environ["SDD_COMMIT_CHOICE"] = "skip"
            sdd_delivery.commit_checkpoint("clarify")
            self.assertEqual(first, sdd_delivery.run("git", "rev-parse", "HEAD", capture=True).stdout)

    def test_pr_proposal_rejects_wrong_base_and_stale_body(self):
        env = {
            "SDD_CHECKPOINT_DIR": ".specify/workflows/runs/delivery-" + "b" * 32,
            "SDD_PR_BASE": "develop", "SDD_PR_TITLE": "", "SDD_PR_BODY_FILE": "",
        }
        (self.root / ".github").mkdir()
        (self.root / ".github" / "pull_request_template.md").write_text("## Summary\n", encoding="utf-8")
        with patch.dict(os.environ, env):
            state = sdd_delivery.checkpoint_directory()
            (state / "pr-proposal.json").write_text(json.dumps({"title": "Feature", "base": "main"}), encoding="utf-8")
            (state / "pr-body.md").write_text("## Summary\nA feature\n", encoding="utf-8")
            (state / "pr-review.txt").write_text("Review actual evidence", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "selected base"):
                sdd_delivery.check_pr_proposal()
            (state / "pr-proposal.json").write_text(json.dumps({"title": "Feature", "base": "develop"}), encoding="utf-8")
            sdd_delivery.check_pr_proposal()
            (state / "pr-body.md").write_text("## Summary\nUnreviewed changes\n", encoding="utf-8")
            with patch.object(sdd_delivery, "run") as run:
                with self.assertRaisesRegex(ValueError, "changed after review"):
                    sdd_delivery.create_pr()
                run.assert_not_called()

    def test_jira_phase_parser_and_source_freshness(self):
        text = (
            "# Tasks\n## Phase 1: Setup\n**Purpose**: Setup\n- [ ] T001 Prepare\n"
            "```text\n## Phase 99: Example\n- [ ] T999 Not a real task\n```\n"
            "## Phase 2: Empty\nNo tasks.\n## Phase 3: Build\n"
            "### Verification\n- [x] T002 Verify (FR-001)\n"
            "### Implementation\n- [ ] T003 Build; depends on T001\n"
            "## Dependencies\nT003 depends on T001\n"
        )
        phases = sdd_jira_subtasks.parse_phases(text)
        self.assertEqual([phase["number"] for phase in phases], [1, 3])
        self.assertEqual(phases[1]["task_ids"], ["T002", "T003"])
        self.assertIn("depends on T001", phases[1]["description"])
        for invalid in (
            "## Phase 1: Setup\n- [ ] T001 A\n## Phase 1: Build\n- [ ] T002 B\n",
            "## Phase 1: Setup\n- [ ] T001 A\n- [ ] T001 B\n",
            "## Tasks\n- [ ] T001 A\n",
        ):
            with self.assertRaises(ValueError):
                sdd_jira_subtasks.parse_phases(invalid)
        env = {
            "SDD_CHECKPOINT_DIR": ".specify/workflows/runs/delivery-" + "c" * 32,
            "SPECIFY_FEATURE_DIRECTORY": "specs/scrum-1-example",
            "SDD_JIRA_SITE": "example.atlassian.net", "SDD_JIRA_PARENT": "SCRUM-2",
        }
        (self.feature / "tasks.md").write_text(text, encoding="utf-8")
        with patch.dict(os.environ, env):
            with self.assertRaisesRegex(ValueError, "must match"):
                sdd_jira_subtasks.prepare()
            os.environ["SDD_JIRA_PARENT"] = "SCRUM-1"
            sdd_jira_subtasks.prepare()
            state = sdd_delivery.checkpoint_directory()
            manifest = json.loads((state / "jira-preview.json").read_text(encoding="utf-8"))
            digest = sdd_jira_subtasks.hashlib.sha256((state / "jira-preview.json").read_bytes()).hexdigest()
            review = {
                "status": "ready", "site": "example.atlassian.net", "parent": "SCRUM-1",
                "issue_type": "Subtask", "preview_sha256": digest,
            }
            (state / "jira-review.json").write_text(json.dumps(review), encoding="utf-8")
            sdd_jira_subtasks.validate("ready")
            issues = [{"marker": phase["marker"], "key": f"SCRUM-{10 + index}"}
                      for index, phase in enumerate(manifest["phases"])]
            receipt = {"preview_sha256": digest, "issues": issues[:1]}
            (state / "jira-result.json").write_text(json.dumps(receipt), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "incomplete"):
                sdd_jira_subtasks.validate("completion")
            receipt["issues"] = issues
            (state / "jira-result.json").write_text(json.dumps(receipt), encoding="utf-8")
            sdd_jira_subtasks.validate("completion")
            (self.feature / "tasks.md").write_text(text + "\nChanged", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "changed after"):
                sdd_jira_subtasks.validate("ready")

    def test_jira_review_status_requires_completed_unchanged_tasks_and_verified_results(self):
        text = "## Phase 1: Setup\n- [ ] T001 Prepare\n## Phase 2: Verify\n- [ ] T002 Test\n"
        env = {
            "SDD_CHECKPOINT_DIR": ".specify/workflows/runs/delivery-" + "a1" * 16,
            "SPECIFY_FEATURE_DIRECTORY": "specs/scrum-1-example",
            "SDD_JIRA_SITE": "example.atlassian.net", "SDD_JIRA_PARENT": "SCRUM-1",
        }
        tasks = self.feature / "tasks.md"
        tasks.write_text(text, encoding="utf-8")
        with patch.dict(os.environ, env):
            sdd_jira_subtasks.prepare()
            state = sdd_delivery.checkpoint_directory()
            manifest_path = state / "jira-preview.json"
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            mappings = [{"marker": phase["marker"], "key": f"SCRUM-{10 + index}"}
                        for index, phase in enumerate(manifest["phases"])]
            receipt = {
                "preview_sha256": sdd_jira_subtasks.hashlib.sha256(manifest_path.read_bytes()).hexdigest(),
                "issues": mappings,
            }
            (state / "jira-result.json").write_text(json.dumps(receipt), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "must be checked"):
                sdd_jira_subtasks.prepare_status()
            checked = text.replace("[ ]", "[x]")
            tasks.write_text(checked, encoding="utf-8")
            sdd_jira_subtasks.prepare_status()
            path = state / "jira-status-preview.json"
            preview_digest = sdd_jira_subtasks.hashlib.sha256(path.read_bytes()).hexdigest()
            transitions = [
                {**issue, "current_status_id": "1", "target_status": "In Review",
                 "target_status_id": "3", "transition_id": "31", "already_in_review": False}
                for issue in mappings
            ]
            # A child already in the destination needs no transition.
            transitions[1].update(current_status_id="3", transition_id=None, already_in_review=True)
            review = {"status": "ready", "preview_sha256": preview_digest, "issues": transitions}
            (state / "jira-status-review.json").write_text(json.dumps(review), encoding="utf-8")
            sdd_jira_subtasks.validate_status("status-ready")
            result = {
                "preview_sha256": preview_digest,
                "issues": [{**issue, "status": "In Review", "status_id": "3"} for issue in mappings],
            }
            result_path = state / "jira-status-result.json"
            result["issues"][0]["status"] = "To Do"
            result_path.write_text(json.dumps(result), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "Not all mapped"):
                sdd_jira_subtasks.validate_status("status-completion")
            result["issues"][0]["status"] = "In Review"
            result_path.write_text(json.dumps(result), encoding="utf-8")
            sdd_jira_subtasks.validate_status("status-completion")
            transitions[0]["transition_id"] = None
            (state / "jira-status-review.json").write_text(json.dumps(review), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "verified transition"):
                sdd_jira_subtasks.validate_status("status-ready")
            tasks.write_text(checked.replace("Prepare", "Changed scope"), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "Task scope changed"):
                sdd_jira_subtasks.prepare_status()


if __name__ == "__main__":
    unittest.main()
