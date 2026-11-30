#!/usr/bin/env python3
"""Create the static file tree that TypeScript builds into dist/."""
from __future__ import annotations

import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
ROOT_FILES = (
    "RoomCalculator.html",
    "faq.html",
    "releasenotes.html",
    "style.css",
    "sw.js",
    "manifest.json",
    "LICENSE",
)
ROOT_DIRS = ("assets", "js")
LEGACY_BUILD = ROOT / "build"


def ignore_non_runtime_files(_directory: str, names: list[str]) -> set[str]:
    return {
        name for name in names
        if name == ".DS_Store" or (name.endswith(".md") and "LICENSE" not in name.upper())
    }


def main() -> None:
    if DIST.is_symlink():
        raise SystemExit("Refusing to replace dist because it is a symbolic link.")
    if LEGACY_BUILD.is_symlink():
        raise SystemExit("Refusing to replace build because it is a symbolic link.")
    if LEGACY_BUILD.exists():
        shutil.rmtree(LEGACY_BUILD)
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()

    for name in ROOT_FILES:
        source = ROOT / name
        if not source.is_file():
            raise SystemExit(f"Required site file is missing: {source}")
        shutil.copy2(source, DIST / name)

    for name in ROOT_DIRS:
        source = ROOT / name
        if not source.is_dir():
            raise SystemExit(f"Required site directory is missing: {source}")
        shutil.copytree(source, DIST / name, ignore=ignore_non_runtime_files)


if __name__ == "__main__":
    main()
