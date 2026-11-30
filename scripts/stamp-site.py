#!/usr/bin/env python3
"""Set the staged static site build ID from its runtime file contents."""
from __future__ import annotations

import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
VERSION_PATH = DIST / "js/version.js"
BUILD_VERSION = re.compile(r'const BUILD_VERSION = "[^"]*";')


def main() -> None:
    if not VERSION_PATH.is_file():
        raise SystemExit(f"Built site is missing {VERSION_PATH}.")

    version_source = VERSION_PATH.read_text()
    if not BUILD_VERSION.search(version_source):
        raise SystemExit("Could not find BUILD_VERSION in dist/js/version.js.")

    digest = hashlib.sha256()
    normalized = BUILD_VERSION.sub('const BUILD_VERSION = "";', version_source)
    digest.update(b"js/version.js\0" + normalized.encode())
    for path in sorted(DIST.rglob("*")):
        if not path.is_file() or path == VERSION_PATH:
            continue
        relative = path.relative_to(DIST).as_posix()
        digest.update(relative.encode() + b"\0" + path.read_bytes() + b"\0")

    build_id = digest.hexdigest()[:16]
    VERSION_PATH.write_text(BUILD_VERSION.sub(f'const BUILD_VERSION = "{build_id}";', version_source))
    print(f"Built static site: {DIST}")
    print(f"BUILD_VERSION: {build_id}")


if __name__ == "__main__":
    main()
