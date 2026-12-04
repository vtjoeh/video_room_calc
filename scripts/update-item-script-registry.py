#!/usr/bin/env python3
"""Generate classic script loaders and precache entries from item definitions."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
OBJECTS = ROOT / "src/js/items/objects"


def replace_block(path: Path, start: str, end: str, body: str) -> None:
    source = path.read_text()
    pattern = re.compile(rf"({re.escape(start)}\n).*?(\n\s*{re.escape(end)})", re.DOTALL)
    updated, count = pattern.subn(lambda match: match.group(1) + body + match.group(2), source, count=1)
    if count != 1:
        raise SystemExit(f"Expected one generated block in {path.relative_to(ROOT)}")
    if updated != source:
        path.write_text(updated)


def main() -> None:
    files = sorted(path.relative_to(OBJECTS).with_suffix("").as_posix() for path in OBJECTS.rglob("*.ts"))
    if not files:
        raise SystemExit("No item definition scripts found")

    html = "\n".join(f'  <script src="./build/js/items/objects/{name}.js"></script>' for name in files)
    replace_block(
        ROOT / "RoomCalculator.html",
        "  <!-- ITEM OBJECT SCRIPTS START -->",
        "  <!-- ITEM OBJECT SCRIPTS END -->",
        html,
    )

    precache = "\n".join(f"  './build/js/items/objects/{name}.js'," for name in files)
    replace_block(
        ROOT / "src/sw.ts",
        "  // ITEM OBJECT SCRIPTS START",
        "  // ITEM OBJECT SCRIPTS END",
        precache,
    )


if __name__ == "__main__":
    main()
