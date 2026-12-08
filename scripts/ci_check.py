#!/usr/bin/env python3
"""Validate the static T3 project and syntax-check its inline JavaScript module."""

from __future__ import annotations

import subprocess
import tempfile
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class ProjectParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=False)
        self.tags: set[str] = set()
        self.ids: set[str] = set()
        self.module_scripts: list[str] = []
        self._in_module_script = False
        self._current_module: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.tags.add(tag.lower())
        attr_map = dict(attrs)
        element_id = attr_map.get("id")
        if element_id:
            self.ids.add(element_id)
        if tag.lower() == "script" and attr_map.get("type", "").lower() == "module":
            self._in_module_script = True
            self._current_module = []

    def handle_data(self, data: str) -> None:
        if self._in_module_script:
            self._current_module.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "script" and self._in_module_script:
            self.module_scripts.append("".join(self._current_module))
            self._in_module_script = False
            self._current_module = []


def main() -> None:
    index_path = ROOT / "index.html"
    original_path = ROOT / "tram_line.html"
    index = index_path.read_bytes()
    original = original_path.read_bytes()
    if index != original:
        raise SystemExit("FAIL: index.html must stay identical to tram_line.html")
    print("PASS: index.html matches tram_line.html")

    parser = ProjectParser()
    parser.feed(index.decode("utf-8"))
    parser.close()
    required_tags = {"html", "head", "body", "script"}
    if not required_tags.issubset(parser.tags):
        missing = ", ".join(sorted(required_tags - parser.tags))
        raise SystemExit(f"FAIL: missing required HTML elements: {missing}")
    if len(parser.module_scripts) != 1 or not parser.module_scripts[0].strip():
        raise SystemExit("FAIL: expected exactly one non-empty inline JavaScript module")
    required_ids = {"scene-wrap", "topbar", "panel", "hud"}
    if not required_ids.issubset(parser.ids):
        missing = ", ".join(sorted(required_ids - parser.ids))
        raise SystemExit(f"FAIL: missing expected simulator elements: {missing}")
    print("PASS: HTML structure and required simulator elements are present")

    with tempfile.TemporaryDirectory() as temp_dir:
        module_path = Path(temp_dir) / "t3-module.mjs"
        module_path.write_text(parser.module_scripts[0], encoding="utf-8")
        subprocess.run(["node", "--check", str(module_path)], check=True)
    print("PASS: embedded JavaScript module syntax is valid")


if __name__ == "__main__":
    main()
