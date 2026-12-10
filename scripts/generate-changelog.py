#!/usr/bin/env python3
"""Generate the GAF changelog from Conventional Commits.

Zero external dependencies (Python 3 stdlib only). Ported from the generator used by
DSH Connect, with the same grouping and formatting rules.

  1. Full changelog across release tags (default):
       python3 scripts/generate-changelog.py --output CHANGELOG.md

  2. Name the commits that are not covered by a tag yet (first release, or a
     release cut before its tag exists):
       python3 scripts/generate-changelog.py \
         --title 3.12-1.00_release --date 2026-12-10 --output CHANGELOG.md

  3. Notes for a single range:
       python3 scripts/generate-changelog.py --from v3.12.0 --to HEAD --title 3.12.1
"""

from __future__ import annotations

import argparse
import datetime as dt
import re
import subprocess
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

REPO_URL = "https://github.com/zzChumo/GAF"

CONVENTIONAL_RE = re.compile(
    r"^(?P<type>[a-z]+)(?:\((?P<scope>[^)]+)\))?(?P<breaking>!)?:\s*(?P<desc>.+)$"
)
SKIP_SUBJECT_RES = [
    re.compile(r"^Merge\b"),
    # Regenerating the changelog must not add an entry about regenerating the changelog.
    re.compile(r"^docs:.*changelog", re.IGNORECASE),
]

# Ordered sections; every type listed here ends up in the changelog.
GROUPS: list[tuple[str, tuple[str, ...]]] = [
    ("Features", ("feat",)),
    ("Bug Fixes", ("fix",)),
    ("Performance", ("perf",)),
    ("Refactoring", ("refactor",)),
    ("Styles", ("style",)),
    ("Testing", ("test",)),
    ("Documentation", ("docs",)),
    ("Build", ("build", "ci")),
    ("Miscellaneous", ("chore",)),
]
TYPE_TO_GROUP: dict[str, str] = {t: title for title, types in GROUPS for t in types}
GROUP_ORDER: dict[str, int] = {title: idx for idx, (title, _) in enumerate(GROUPS)}

HEADER = """# GS App Frame (GAF) Changelog

All notable changes to GAF and its ChatUI (CUI) component layer are documented here.
Generated from [Conventional Commits](https://www.conventionalcommits.org/) by
`scripts/generate-changelog.py` — regenerate it instead of editing by hand.

Versions follow `<GAF version>-<CUI version>_<stage>`, e.g. `3.12-1.00_release` is
ChatUI 1.00 on top of GS App Frame 3.12, released.
"""


@dataclass(frozen=True)
class Commit:
    sha: str
    short_sha: str
    date: str
    commit_type: str
    scope: str | None
    breaking: bool
    description: str


def run_git(*args: str) -> str:
    proc = subprocess.run(
        ["git", *args],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
    )
    return proc.stdout


def parse_commit(sha: str, date: str, subject: str) -> Commit | None:
    subject = subject.strip()
    if not subject:
        return None
    for skip_re in SKIP_SUBJECT_RES:
        if skip_re.search(subject):
            return None
    match = CONVENTIONAL_RE.match(subject)
    if not match:
        return None
    ctype = match.group("type")
    if ctype not in TYPE_TO_GROUP:
        return None
    scope = match.group("scope")
    desc = match.group("desc").strip()
    if desc:
        desc = desc[0].upper() + desc[1:]
    return Commit(
        sha=sha,
        short_sha=sha[:8],
        date=date,
        commit_type=ctype,
        scope=scope,
        breaking=bool(match.group("breaking")),
        description=desc,
    )


def collect_commits(rev_range: str, first_parent: bool = False) -> list[Commit]:
    args = ["log", "--no-merges", "--format=%H%x1f%cs%x1f%s"]
    if first_parent:
        args.append("--first-parent")
    args.append(rev_range)
    raw = run_git(*args)
    commits: list[Commit] = []
    for line in raw.splitlines():
        if not line.strip():
            continue
        parts = line.split("\x1f", 2)
        if len(parts) != 3:
            continue
        parsed = parse_commit(parts[0], parts[1], parts[2])
        if parsed is not None:
            commits.append(parsed)
    return commits


def render_section(title: str, date: str | None, commits: Iterable[Commit]) -> str:
    by_group: dict[str, list[Commit]] = defaultdict(list)
    for c in commits:
        by_group[TYPE_TO_GROUP[c.commit_type]].append(c)

    heading = f"## [{title}]" if not date else f"## [{title}] - {date}"
    lines = [heading]
    if not by_group:
        lines.append("")
        lines.append("_No notable changes._")
        return "\n".join(lines)

    for group_name in sorted(by_group.keys(), key=lambda g: GROUP_ORDER[g]):
        lines.append("")
        lines.append(f"### {group_name}")
        lines.append("")
        for c in by_group[group_name]:
            prefix = f"**{c.scope}**: " if c.scope else ""
            breaking = "**BREAKING** " if c.breaking else ""
            link = f"[`{c.short_sha}`]({REPO_URL}/commit/{c.sha})"
            lines.append(f"- {breaking}{prefix}{c.description} ({link})")
    return "\n".join(lines)


def list_release_tags(target_ref: str, since_ref: str | None) -> list[tuple[str, str, str]]:
    """Return `(tag_name, effective_commit_on_branch, date)` ordered newest -> oldest."""
    branch_commits = set(run_git("rev-list", target_ref).splitlines())
    raw = run_git(
        "for-each-ref",
        "--sort=-creatordate",
        "--format=%(refname:short)%09%(objectname)%09%(*objectname)%09%(creatordate:short)",
        "refs/tags/v*",
    )

    since_sha: str | None = None
    if since_ref:
        since_sha = run_git("rev-parse", f"{since_ref}^{{commit}}").strip()

    tags: list[tuple[str, str, str]] = []
    seen_commits: set[str] = set()
    for line in raw.splitlines():
        if not line.strip():
            continue
        name, obj_sha, peeled_sha, date = line.split("\t")
        commit_sha = peeled_sha or obj_sha

        effective: str | None = None
        if commit_sha in branch_commits:
            effective = commit_sha
        else:
            parents = run_git("rev-list", "--parents", "-n", "1", commit_sha).strip().split()[1:]
            for parent in parents:
                if parent in branch_commits:
                    effective = parent
                    break
        if effective is None:
            continue

        if since_sha is not None and effective != since_sha:
            rc = subprocess.run(
                ["git", "merge-base", "--is-ancestor", since_sha, effective],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            ).returncode
            if rc != 0:
                continue

        if effective in seen_commits:
            continue
        seen_commits.add(effective)
        tags.append((name, effective, date))

    return tags


def generate_full_changelog(
    target_ref: str,
    since_ref: str | None,
    release_title: str | None = None,
    release_date: str | None = None,
) -> str:
    tags = list_release_tags(target_ref, since_ref)
    sections: list[str] = [HEADER.rstrip()]

    title = release_title or "Unreleased"
    date = release_date if release_title else None

    if tags:
        newest_sha = tags[0][1]
        commits = collect_commits(f"{newest_sha}..{target_ref}")
        if commits or release_title:
            sections.append(render_section(title, date, commits))
    else:
        rev_range = f"{since_ref}..{target_ref}" if since_ref else target_ref
        sections.append(render_section(title, date, collect_commits(rev_range)))

    for idx, (tag_name, commit_sha, tag_date) in enumerate(tags):
        if tag_name == since_ref:
            break
        if idx + 1 < len(tags):
            prev_sha = tags[idx + 1][1]
            rev_range = f"{prev_sha}..{commit_sha}"
        elif since_ref:
            rev_range = f"{since_ref}..{commit_sha}"
        else:
            rev_range = commit_sha
        commits = collect_commits(rev_range)
        if not commits:
            continue
        sections.append(render_section(tag_name.lstrip("v"), tag_date, commits))

    return "\n\n".join(sections) + "\n"


def generate_range_notes(from_ref: str, to_ref: str, title: str | None) -> str:
    commits = collect_commits(f"{from_ref}..{to_ref}")
    date = dt.date.today().isoformat()
    label = (title or to_ref).lstrip("v")
    body = render_section(label, date, commits)
    return f"# Release Notes — {label}\n\n_Range: `{from_ref}..{to_ref}`_\n\n{body}\n"


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Generate the GAF changelog from Conventional Commits.")
    parser.add_argument("--from", dest="from_ref", help="Start ref for single-range notes mode")
    parser.add_argument("--to", dest="to_ref", default="HEAD", help="End ref (default: HEAD)")
    parser.add_argument("--title", help="Name the commits that no tag covers yet, e.g. 3.12-1.00_release")
    parser.add_argument("--date", help="Date for that untagged section (default: no date)")
    parser.add_argument("--since", dest="since_ref", help="Lower-bound ref (tag or commit) for the full changelog")
    parser.add_argument("-o", "--output", type=Path, help="Output Markdown path (prints to stdout if omitted)")
    args = parser.parse_args(argv)

    if args.from_ref:
        content = generate_range_notes(args.from_ref, args.to_ref, args.title)
    else:
        content = generate_full_changelog(args.to_ref, args.since_ref, args.title, args.date)

    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(content, encoding="utf-8")
        print(f"Wrote {args.output} ({len(content)} bytes)")
    else:
        sys.stdout.write(content)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
