"""Build and verify reviewable Jira phase manifests; remote writes belong to the skill."""

import hashlib
import json
import os
import re
import sys

import sdd_delivery


def parse_phases(text):
    phases = []
    current = None
    seen_tasks = set()
    seen_phases = set()
    fence = None
    for line in text.splitlines():
        fenced = re.match(r"^\s*(`{3,}|~{3,})", line)
        if fenced:
            marker = fenced[1]
            if fence is None:
                fence = marker
            elif marker[0] == fence[0] and len(marker) >= len(fence):
                fence = None
            if current is not None:
                current["lines"].append(line)
            continue
        if fence is not None:
            if current is not None:
                current["lines"].append(line)
            continue
        heading = re.match(r"^## Phase (\d+):\s*(.+?)\s*$", line)
        if heading:
            number = int(heading[1])
            if number in seen_phases:
                raise ValueError(f"Duplicate phase number: {number}")
            seen_phases.add(number)
            current = {"number": number, "title": heading[2], "task_ids": [], "lines": []}
            phases.append(current)
        elif line.startswith("## "):
            current = None
        else:
            task = re.match(r"^\s*[-*]\s+\[[ xX]\]\s+(T\d+)\b", line)
            if task:
                if current is None:
                    raise ValueError(f"Task {task[1]} is outside a Phase heading.")
                if task[1] in seen_tasks:
                    raise ValueError(f"Duplicate task ID: {task[1]}")
                seen_tasks.add(task[1])
                current["task_ids"].append(task[1])
            if current is not None:
                current["lines"].append(line)
    result = []
    for phase in phases:
        if phase["task_ids"]:
            phase["description"] = "\n".join(phase.pop("lines")).strip()
            result.append(phase)
    if not result:
        raise ValueError("No implementation tasks were found under '## Phase N:' headings.")
    return result


def source():
    feature = os.environ.get("SPECIFY_FEATURE_DIRECTORY", "").replace("\\", "/")
    if not re.fullmatch(sdd_delivery.FEATURE_PATTERN, feature):
        raise ValueError("Invalid selected feature directory.")
    path = sdd_delivery.ROOT.joinpath(*feature.split("/"), "tasks.md")
    if (
        any(p.is_symlink() for p in (path, path.parent, path.parent.parent))
        or not path.resolve().is_relative_to(sdd_delivery.ROOT.resolve())
    ):
        raise ValueError("tasks.md must remain inside this checkout without links.")
    content = path.read_bytes()
    return feature, content, hashlib.sha256(content).hexdigest()


def prepare():
    feature, content, digest = source()
    parent = os.environ.get("SDD_JIRA_PARENT", "").strip().upper()
    site = os.environ.get("SDD_JIRA_SITE", "").strip().lower()
    if not re.fullmatch(r"[A-Z][A-Z0-9_]*-\d+", parent):
        raise ValueError("Supply the related Jira parent issue key.")
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9.-]*\.atlassian\.net", site):
        raise ValueError("Supply the Jira site hostname, without a URL path.")
    feature_key = re.match(r"specs/([a-z][a-z0-9]*-\d+)-", feature)[1].upper()
    if feature_key != parent:
        raise ValueError("The Jira parent must match the selected feature's Jira key.")
    text = content.decode("utf-8-sig")
    phases = parse_phases(text)
    dependencies = re.search(r"(?ms)^## Dependencies[^\n]*\n(.*?)(?=^## |\Z)", text)
    for phase in phases:
        marker = hashlib.sha256(f"{site}/{parent}/{feature}/phase-{phase['number']}".encode()).hexdigest()[:24]
        phase["marker"] = f"sdd-phase-{marker}"
        phase["summary"] = f"{parent} - Phase {phase['number']}: {phase['title']}"
        if len(phase["summary"]) > 255:
            raise ValueError("A phase summary exceeds Jira's 255-character limit; shorten the phase heading.")
        phase["description"] = (
            f"SDD phase marker: {phase['marker']}\n"
            f"Source: {feature}/tasks.md\nSource SHA-256: {digest}\n"
            f"Tasks: {', '.join(phase['task_ids'])}\n\n{phase['description']}"
        )
        if dependencies:
            phase["description"] += "\n\n## Source dependency context\n\n" + dependencies[1].strip()
    manifest = {"site": site, "parent": parent, "feature": feature, "source_sha256": digest, "phases": phases}
    path = sdd_delivery.checkpoint_directory() / "jira-preview.json"
    path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Jira phase preview: {path}\nReview {len(phases)} phases before publishing to {parent}.")


def validate(operation):
    state = sdd_delivery.checkpoint_directory()
    manifest = json.loads((state / "jira-preview.json").read_text(encoding="utf-8"))
    feature, _, digest = source()
    if manifest["feature"] != feature or manifest["source_sha256"] != digest:
        raise ValueError("tasks.md changed after the Jira preview; generate and approve a new preview.")
    review = json.loads((state / "jira-review.json").read_text(encoding="utf-8"))
    preview_digest = hashlib.sha256((state / "jira-preview.json").read_bytes()).hexdigest()
    if (
        review.get("preview_sha256") != preview_digest
        or review.get("parent") != manifest["parent"] or review.get("site") != manifest["site"]
        or review.get("status") != "ready"
        or not isinstance(review.get("issue_type"), str) or not review["issue_type"].strip()
    ):
        raise ValueError("The Jira preview is not verified and ready for approval.")
    if operation == "completion":
        receipt = json.loads((state / "jira-result.json").read_text(encoding="utf-8"))
        if receipt.get("preview_sha256") != preview_digest:
            raise ValueError("Jira publishing receipt does not match the approved preview.")
        issues = receipt.get("issues", [])
        expected = {phase["marker"] for phase in manifest["phases"]}
        actual = [issue.get("marker") for issue in issues]
        keys = [issue.get("key", "") for issue in issues]
        if (
            len(actual) != len(expected) or set(actual) != expected
            or len(set(keys)) != len(keys)
            or any(not re.fullmatch(re.escape(manifest["parent"].rsplit("-", 1)[0]) + r"-\d+", key) for key in keys)
        ):
            raise ValueError("Jira publishing is incomplete or has duplicate/malformed phase mappings.")
    print(f"Jira {operation} check passed.")


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in {"preview", "ready", "completion"}:
        raise ValueError("Expected preview, ready or completion.")
    if sys.argv[1] == "preview":
        prepare()
    else:
        validate(sys.argv[1])


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as error:
        print(f"Jira phase publishing failed: {error}", file=sys.stderr)
        sys.exit(1)
