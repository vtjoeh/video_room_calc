#!/usr/bin/env python3
"""Copy the complete dist/ site into a new immutable deployment directory."""
from __future__ import annotations

import argparse
import subprocess
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="new deployment directory outside the source checkout")
    output = parser.parse_args().output.expanduser().resolve()
    if output == ROOT or ROOT in output.parents:
        raise SystemExit("Output must be outside the source checkout.")
    if output.exists():
        raise SystemExit("Output path must not already exist.")

    status = subprocess.run(["git", "status", "--porcelain"], cwd=ROOT, check=True, text=True, capture_output=True).stdout
    if status.strip():
        raise SystemExit("Source checkout must be clean for deployment provenance.")
    subprocess.run(["npm", "run", "build"], cwd=ROOT, check=True)
    branch = subprocess.run(["git", "branch", "--show-current"], cwd=ROOT, check=True, text=True, capture_output=True).stdout.strip()
    revision = subprocess.run(["git", "rev-parse", "HEAD"], cwd=ROOT, check=True, text=True, capture_output=True).stdout.strip()
    if not DIST.is_dir():
        raise SystemExit("The build did not create dist/.")
    shutil.copytree(DIST, output)

    version_source = (output / "js/version.js").read_text()
    app_version = version_source.split('const APP_VERSION = "', 1)[1].split('";', 1)[0]
    build_id = version_source.split('const BUILD_VERSION = "', 1)[1].split('";', 1)[0]
    print(f"Prepared: {output}")
    print(f"APP_VERSION: {app_version}")
    print(f"BUILD_VERSION: {build_id}")
    print(f"Source: {branch} {revision}")


if __name__ == "__main__":
    main()
