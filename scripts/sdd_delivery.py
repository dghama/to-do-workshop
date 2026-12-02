"""Safety checks and external operations for the SDD delivery workflow."""

import json
import os
from pathlib import Path
import re
import secrets
import shlex
import shutil
import subprocess
import sys
import time
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parents[1]
FEATURE_PATTERN = r"specs/[a-z][a-z0-9]*-[0-9]+-[a-z0-9]+(?:-[a-z0-9]+){0,4}"


def copilot_agent_args():
    extra = os.environ.get("SPECKIT_INTEGRATION_COPILOT_EXTRA_ARGS", "").strip()
    tokens = shlex.split(extra)
    if any(token == "--agent" or token.startswith("--agent=") for token in tokens):
        raise ValueError("Remove --agent from SPECKIT_INTEGRATION_COPILOT_EXTRA_ARGS; the workflow selects sdd-delivery.")
    return "--agent sdd-delivery" + (" " + extra if extra else "")


def run(*args, capture=False, env=None, timeout=120):
    executable = shutil.which(args[0])
    if not executable:
        raise ValueError(f"Required executable not found: {args[0]}")
    return subprocess.run(
        (executable, *args[1:]), cwd=ROOT, check=True, text=True, env=env,
        stdout=subprocess.PIPE if capture else None, timeout=timeout,
    )


def preflight():
    if Path.cwd().resolve() != ROOT:
        raise ValueError("Run the workflow from the repository root.")
    git_root = run("git", "rev-parse", "--show-toplevel", capture=True).stdout.strip()
    if not git_root or Path(git_root).resolve() != ROOT.resolve():
        raise ValueError("The workflow must run in the current repository checkout root.")
    if not (ROOT / ".specify" / "memory" / "constitution.md").is_file():
        raise ValueError("A project constitution is required before starting delivery.")
    feature = os.environ.get("SDD_FEATURE", "").replace("\\", "/")
    if not re.fullmatch(FEATURE_PATTERN, feature):
        raise ValueError("Feature must be specs/<lowercase-jira-key>-<short-name>.")
    selected = os.environ.get("SPECIFY_FEATURE_DIRECTORY", "").replace("\\", "/")
    if selected != feature:
        raise ValueError("SPECIFY_FEATURE_DIRECTORY must match the workflow feature.")
    directory = ROOT.joinpath(*feature.split("/"))
    if directory.is_symlink() or directory.parent.is_symlink():
        raise ValueError("The feature directory and specs directory must not be links.")
    mode = os.environ.get("SDD_MODE")
    if mode == "new" and directory.exists():
        raise ValueError("New feature directory already exists; choose existing mode.")
    if mode == "new" and run("git", "status", "--porcelain", capture=True).stdout.strip():
        raise ValueError("New features require a clean checkout before creating a branch. Preserve your changes first.")
    if mode == "existing" and not (directory / "spec.md").is_file():
        raise ValueError("Existing feature must contain spec.md.")
    if mode not in {"new", "existing"}:
        raise ValueError("Mode must be new or existing.")
    if mode == "existing" and (directory / "spec.md").is_symlink():
        raise ValueError("The feature specification must not be a link.")
    print(f"Selected {mode} feature: {feature}")


def check_artifact(kind):
    feature = os.environ.get("SPECIFY_FEATURE_DIRECTORY", "").replace("\\", "/")
    if not re.fullmatch(FEATURE_PATTERN, feature):
        raise ValueError("Invalid selected feature directory.")
    directory = ROOT.joinpath(*feature.split("/"))
    if directory.is_symlink() or directory.parent.is_symlink():
        raise ValueError("The feature directory and specs directory must not be links.")
    path = directory / ("tasks.md" if kind == "completion" else f"{kind}.md")
    if path.is_symlink() or not path.is_file() or not path.read_text(encoding="utf-8").strip():
        raise ValueError(f"Required feature artifact is missing or empty: {path.name}.")
    if kind == "completion":
        text = path.read_text(encoding="utf-8")
        tasks = re.findall(r"(?m)^\s*[-*]\s+\[([ xX])\]\s+(T\d+)\b", text)
        if not tasks or any(mark == " " for mark, _ in tasks):
            raise ValueError("Implementation tasks are missing or incomplete; review tasks.md.")
    print(f"Feature artifact check passed: {kind}")


def persistence():
    manifest = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    if not manifest.get("scripts", {}).get("test:persistence"):
        raise ValueError(
            "A root test:persistence script with real database-backed feature tests "
            "is required before persistence validation."
        )
    password = secrets.token_hex(24)
    name = "sdd-test-" + secrets.token_hex(12)
    container_id = None
    try:
        result = run(
            "docker", "run", "--detach", "--name", name,
            "--publish", "127.0.0.1::5432",
            "--env", "POSTGRES_USER=sdd", "--env", f"POSTGRES_PASSWORD={password}",
            "--env", "POSTGRES_DB=sdd", "postgres:18-alpine", capture=True,
        )
        container_id = result.stdout.strip()
        if not re.fullmatch(r"[a-f0-9]{12,64}", container_id):
            raise ValueError("Docker did not return a valid container ID.")
        deadline = time.monotonic() + 90
        while time.monotonic() < deadline:
            ready = subprocess.run(
                ["docker", "exec", container_id, "pg_isready", "-U", "sdd", "-d", "sdd"],
                cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                check=False, timeout=10,
            )
            if ready.returncode == 0:
                break
            time.sleep(2)
        else:
            raise ValueError("Disposable PostgreSQL did not become ready.")
        port = run("docker", "port", container_id, "5432/tcp", capture=True).stdout.strip()
        match = re.fullmatch(r"127\.0\.0\.1:(\d+)", port)
        if not match:
            raise ValueError("Docker did not return a loopback-only PostgreSQL port.")
        env = os.environ.copy()
        env["DATABASE_URL"] = f"postgresql://sdd:{password}@127.0.0.1:{match.group(1)}/sdd?schema=public"
        run("corepack", "pnpm", "db:migrate", env=env, timeout=360)
        run("corepack", "pnpm", "run", "test:persistence", env=env, timeout=360)
    finally:
        if container_id and re.fullmatch(r"[a-f0-9]{12,64}", container_id):
            run("docker", "rm", "--force", container_id)


def validate_body(template, body):
    def markers(text):
        return [
            re.sub(r"\[[xX]\]", "[ ]", line.strip())
            for line in text.splitlines()
            if line.startswith("## ") or re.match(r"^\s*- \[[ xX]\] ", line)
            or line.strip().startswith("<!--")
        ]

    required = markers(template)
    actual = markers(body)
    remaining = iter(actual)
    if not all(any(item == candidate for candidate in remaining) for item in required):
        raise ValueError("PR body must preserve the repository template headings, checklists and comments in order.")


def create_pr():
    base = os.environ.get("SDD_PR_BASE", "").strip()
    title = os.environ.get("SDD_PR_TITLE", "").strip()
    body_name = os.environ.get("SDD_PR_BODY_FILE", "").strip()
    if not base or not title or not body_name:
        raise ValueError("PR base, title and body file must be supplied before approval.")
    run("git", "check-ref-format", "--branch", base, capture=True)
    body_path = Path(body_name).resolve(strict=True)
    body = body_path.read_text(encoding="utf-8")
    template = (ROOT / ".github" / "pull_request_template.md").read_text(encoding="utf-8")
    validate_body(template, body)
    branch = run("git", "branch", "--show-current", capture=True).stdout.strip()
    if not branch or branch == base or branch in {"main", "master", "develop"}:
        raise ValueError("Create the PR from a feature branch, not the base or a protected branch.")
    if run("git", "status", "--porcelain", capture=True).stdout.strip():
        raise ValueError("Commit or remove all worktree changes before creating the PR.")
    head = run("git", "rev-parse", "HEAD", capture=True).stdout.strip()
    remote = run("git", "ls-remote", "--heads", "origin", branch, capture=True).stdout.strip()
    if not remote or remote.split()[0] != head:
        raise ValueError("Push the current feature branch to origin before creating the PR.")
    if not run("git", "ls-remote", "--heads", "origin", base, capture=True).stdout.strip():
        raise ValueError("The selected base branch does not exist on origin.")
    repo_info = json.loads(run("gh", "repo", "view", "origin", "--json", "nameWithOwner,url", capture=True).stdout)
    host = urlparse(repo_info["url"]).hostname
    if not host or not re.fullmatch(r"[^/]+/[^/]+", repo_info["nameWithOwner"]):
        raise ValueError("Could not determine the origin GitHub repository.")
    repo = f"{host}/{repo_info['nameWithOwner']}"
    existing = json.loads(run(
        "gh", "pr", "list", "--repo", repo, "--head", branch, "--base", base,
        "--state", "open", "--json", "url", capture=True,
    ).stdout)
    if len(existing) > 1:
        raise ValueError("Multiple matching open PRs found; inspect them manually.")
    if existing:
        print(f"Existing PR: {existing[0]['url']}")
        return
    run(
        "gh", "pr", "create", "--repo", repo, "--head", branch, "--base", base,
        "--title", title, "--body-file", str(body_path),
    )


def main():
    operations = {"preflight": preflight, "persistence": persistence, "pr": create_pr}
    if len(sys.argv) != 2:
        raise ValueError("Expected one operation.")
    if sys.argv[1] == "agent-args":
        print(copilot_agent_args())
    elif sys.argv[1] in {"spec", "plan", "tasks", "completion"}:
        check_artifact(sys.argv[1])
    elif sys.argv[1] in operations:
        operations[sys.argv[1]]()
    else:
        raise ValueError("Unknown SDD delivery operation.")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        print(f"SDD delivery failed: command exited with code {error.returncode}.", file=sys.stderr)
        sys.exit(1)
    except subprocess.TimeoutExpired:
        print("SDD delivery failed: command timed out.", file=sys.stderr)
        sys.exit(1)
    except (OSError, ValueError) as error:
        print(f"SDD delivery failed: {error}", file=sys.stderr)
        sys.exit(1)
