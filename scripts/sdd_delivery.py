"""Safety checks and external operations for the SDD delivery workflow."""

import json
import hashlib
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
COMMIT_STAGES = {
    "specify": "docs: specify",
    "clarify": "docs: clarify",
    "plan": "docs: plan",
    "tasks": "docs: generate tasks for",
    "checklist": "docs: add requirements checklist for",
    "analyze": "docs: record analysis for",
    "implementation": "feat: implement",
    "validation": "test: validate",
}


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
    if mode == "existing":
        branch = run("git", "branch", "--show-current", capture=True).stdout.strip()
        if not branch or branch in {"main", "master", "develop"}:
            raise ValueError("Existing-feature delivery requires its feature branch before any stage writes.")
    if os.environ.get("SDD_JIRA_ENABLED", "no") == "yes":
        parent = os.environ.get("SDD_JIRA_PARENT", "").strip().upper()
        site = os.environ.get("SDD_JIRA_SITE", "").strip()
        if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9.-]*\.atlassian\.net", site):
            raise ValueError("Jira publishing requires a site hostname.")
        key = re.match(r"specs/([a-z][a-z0-9]*-\d+)-", feature)[1].upper()
        if parent != key:
            raise ValueError("Jira publishing parent must match the selected feature key.")
    if os.environ.get("SDD_CHECKPOINT_DIR"):
        state = checkpoint_directory()
        baseline = state / "baseline.json"
        if not baseline.exists():
            baseline.write_text(json.dumps({"excluded": changed_paths()}), encoding="utf-8")
    print(f"Selected {mode} feature: {feature}")


def checkpoint_directory():
    name = os.environ.get("SDD_CHECKPOINT_DIR", "").replace("\\", "/")
    if not re.fullmatch(r"\.specify/workflows/runs/delivery-[a-f0-9]{32}", name):
        raise ValueError("A wrapper-generated checkpoint directory is required.")
    path = ROOT.joinpath(*name.split("/"))
    if not path.resolve().is_relative_to(ROOT.resolve()) or any(p.is_symlink() for p in (path, *path.parents)):
        raise ValueError("Checkpoint state must remain inside this checkout without links.")
    path.mkdir(parents=True, exist_ok=True)
    return path


def changed_paths():
    changed = run(
        "git", "diff", "--no-ext-diff", "--no-renames", "--name-only", "-z", "HEAD", capture=True,
    ).stdout
    untracked = run("git", "ls-files", "--others", "--exclude-standard", "-z", capture=True).stdout
    return sorted(set(filter(None, (changed + untracked).split("\0"))))


def checkpoint_digest(paths):
    digest = hashlib.sha256()
    for name in paths:
        path = ROOT / name
        if (
            not path.resolve().is_relative_to(ROOT.resolve())
            or any(p.is_symlink() for p in (path, *path.parents))
        ):
            raise ValueError(f"Cannot automatically commit a linked or external path: {name}")
        if path.name == ".env" or path.name.startswith(".env."):
            raise ValueError(f"Cannot automatically commit an environment file: {name}")
        digest.update(name.encode("utf-8") + b"\0")
        digest.update(path.read_bytes() if path.is_file() else b"\0deleted")
        digest.update(str(path.stat().st_mode if path.exists() else 0).encode("ascii"))
    return digest.hexdigest()


def propose_commit(stage):
    if stage not in COMMIT_STAGES:
        raise ValueError("Unknown commit checkpoint.")
    state = checkpoint_directory()
    baseline = json.loads((state / "baseline.json").read_text(encoding="utf-8"))
    changed = changed_paths()
    excluded = sorted(set(changed) & set(baseline["excluded"]))
    paths = sorted(set(changed) - set(baseline["excluded"]))
    branch = run("git", "branch", "--show-current", capture=True).stdout.strip()
    feature = os.environ.get("SPECIFY_FEATURE_DIRECTORY", "").replace("\\", "/")
    if not re.fullmatch(FEATURE_PATTERN, feature):
        raise ValueError("Invalid selected feature directory.")
    proposal = {
        "stage": stage, "branch": branch,
        "head": run("git", "rev-parse", "HEAD", capture=True).stdout.strip(),
        "paths": paths, "digest": checkpoint_digest(paths),
        "message": f"{COMMIT_STAGES[stage]} {feature.split('/')[-1]}",
        "token": secrets.token_hex(16),
    }
    (state / f"{stage}.json").write_text(json.dumps(proposal, indent=2), encoding="utf-8")
    summary = (
        f"Suggested commit: {proposal['message']}\n"
        f"Branch: {branch}\n"
        "Included paths (also includes uncommitted work from earlier skipped checkpoints):\n"
        + ("\n".join(paths) or "(none; choose skip)") + "\n"
        "Pre-existing dirty paths excluded from automatic commits:\n"
        + ("\n".join(excluded) or "(none)") + "\n"
        "Review the actual diff before choosing commit or skip. No push is performed.\n"
    )
    (state / f"{stage}.txt").write_text(summary, encoding="utf-8")
    print(summary)


def commit_checkpoint(stage):
    if stage not in COMMIT_STAGES:
        raise ValueError("Unknown commit checkpoint.")
    choice = os.environ.get("SDD_COMMIT_CHOICE", "")
    if choice == "skip":
        print(f"Skipped {stage} commit; changes remain in the checkout.")
        return
    if choice != "commit":
        raise ValueError("An explicit commit or skip choice is required.")
    state = checkpoint_directory()
    proposal = json.loads((state / f"{stage}.json").read_text(encoding="utf-8"))
    branch = run("git", "branch", "--show-current", capture=True).stdout.strip()
    head = run("git", "rev-parse", "HEAD", capture=True).stdout.strip()
    marker = f"SDD-Checkpoint: {proposal['token']}"
    if branch != proposal["branch"]:
        raise ValueError("The branch changed after the proposal; review a new proposal.")
    if head != proposal["head"]:
        # A crash can occur after Git commits but before Specify checkpoints the step.
        parent = run("git", "rev-parse", "HEAD^", capture=True).stdout.strip()
        message = run("git", "log", "-1", "--format=%B", capture=True).stdout
        if parent == proposal["head"] and marker in message.splitlines():
            print(f"Checkpoint already committed: {head}")
            return
        raise ValueError("HEAD changed after the proposal; review a new proposal.")
    paths = proposal["paths"]
    if not paths:
        raise ValueError("There are no scoped changes to commit; choose skip.")
    if checkpoint_digest(paths) != proposal["digest"]:
        raise ValueError("Proposed files changed after review; review a new proposal.")
    if not branch or branch in {"main", "master", "develop"}:
        raise ValueError("Checkpoint commits require a feature branch.")
    # --only preserves unrelated staged changes and excludes them from this commit.
    run("git", "add", "--", *paths)
    run(
        "git", "commit", "--only", "-m", proposal["message"], "-m", marker,
        "-m", "Co-authored-by: Copilot App <223556219+Copilot@users.noreply.github.com>",
        "--", *paths, timeout=900,
    )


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


def check_pr_proposal():
    state = checkpoint_directory()
    proposal_path = state / "pr-proposal.json"
    if any((state / name).is_symlink() for name in ("pr-proposal.json", "pr-body.md", "pr-review.txt")):
        raise ValueError("PR proposal files must not be links.")
    proposal = json.loads(proposal_path.read_text(encoding="utf-8"))
    if not isinstance(proposal.get("title"), str) or not proposal["title"].strip():
        raise ValueError("The PR proposal must include a nonempty title.")
    if proposal.get("base") != os.environ.get("SDD_PR_BASE", ""):
        raise ValueError("The PR proposal must use the workflow's selected base.")
    body_path = state / "pr-body.md"
    body = body_path.read_text(encoding="utf-8")
    template = (ROOT / ".github" / "pull_request_template.md").read_text(encoding="utf-8")
    validate_body(template, body)
    if not (state / "pr-review.txt").read_text(encoding="utf-8").strip():
        raise ValueError("A readable PR review summary is required.")
    receipt = {
        "proposal_sha256": hashlib.sha256(proposal_path.read_bytes()).hexdigest(),
        "body_sha256": hashlib.sha256(body_path.read_bytes()).hexdigest(),
    }
    (state / "pr-reviewed.json").write_text(json.dumps(receipt), encoding="utf-8")
    print(f"Suggested PR: {proposal['title']}\nBody: {body_path}\nReview the proposal; push remains manual.")


def create_pr():
    base = os.environ.get("SDD_PR_BASE", "").strip()
    title = os.environ.get("SDD_PR_TITLE", "").strip()
    body_name = os.environ.get("SDD_PR_BODY_FILE", "").strip()
    if not title and not body_name and os.environ.get("SDD_CHECKPOINT_DIR"):
        state = checkpoint_directory()
        proposal_path = state / "pr-proposal.json"
        body_path = state / "pr-body.md"
        receipt = json.loads((state / "pr-reviewed.json").read_text(encoding="utf-8"))
        if (
            receipt["proposal_sha256"] != hashlib.sha256(proposal_path.read_bytes()).hexdigest()
            or receipt["body_sha256"] != hashlib.sha256(body_path.read_bytes()).hexdigest()
        ):
            raise ValueError("The PR proposal changed after review; obtain fresh approval.")
        proposal = json.loads(proposal_path.read_text(encoding="utf-8"))
        if proposal["base"] != base:
            raise ValueError("The PR proposal base changed.")
        title, body_name = proposal["title"], str(body_path)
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
    operations = {"preflight": preflight, "persistence": persistence, "pr": create_pr, "pr-proposal": check_pr_proposal}
    if len(sys.argv) == 3 and sys.argv[1] in {"propose-commit", "commit"}:
        operation = propose_commit if sys.argv[1] == "propose-commit" else commit_checkpoint
        operation(sys.argv[2])
        return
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
