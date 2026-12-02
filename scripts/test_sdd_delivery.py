import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace

import sdd_delivery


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


if __name__ == "__main__":
    unittest.main()
