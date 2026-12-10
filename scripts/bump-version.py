#!/usr/bin/env python3
"""Keep the demo asset URLs (?v=...) in sync with gaf/version.json.

The demos are plain static files, so the cache-busting query cannot come from a build.
This script is the single place that stamps it:

    python3 scripts/bump-version.py            # re-stamp with the version in version.json
    python3 scripts/bump-version.py --set 3.13.0   # change the version, then re-stamp
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VERSION_FILE = ROOT / "gaf" / "version.json"
TARGETS = [ROOT / "V3" / "Demo.html", ROOT / "CUI-V3" / "index.html"]
PATTERN = re.compile(r'(\?v=)([0-9A-Za-z._-]+)')


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Stamp ?v= in the demo pages from gaf/version.json.")
    parser.add_argument("--set", dest="new_version", help="New asset version to write into version.json first")
    args = parser.parse_args(argv)

    data = json.loads(VERSION_FILE.read_text(encoding="utf-8"))
    if args.new_version:
        data["assetVersion"] = args.new_version
        VERSION_FILE.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
        print(f"version.json -> {args.new_version}")

    version = data["assetVersion"]
    changed = 0
    for path in TARGETS:
        text = path.read_text(encoding="utf-8")
        new_text, count = PATTERN.subn(lambda m: m.group(1) + version, text)
        if count:
            path.write_text(new_text, encoding="utf-8")
            changed += count
            print(f"{path.relative_to(ROOT)}: stamped {count} URL(s) with {version}")
        else:
            print(f"{path.relative_to(ROOT)}: no ?v= URLs found")
    if not changed:
        print("nothing to do", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
