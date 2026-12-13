"""Konsistenz der ICM-System-Map unter map/.

Die Karte ist Dokumentation, kein Laufzeitcode. Diese Tests verhindern, dass
sie still veraltet: Links und Eingabepfade müssen auflösen, der generierte
Index muss aktuell sein und jedes Quellzitat `pfad:zeile` (`Anker`) muss einen
Anker tragen, der in der zitierten Datei noch vorkommt. Verschobene Zeilen sind
nur eine Warnung; ein verschwundener Anker ist ein Fehler. Die Tests schreiben
nichts in das Repository.
"""
from __future__ import annotations

import re
import shutil
import subprocess
import sys
import warnings
from pathlib import Path

from conftest import ROOT

MAP = ROOT / "map"
TOOLS = MAP / "_tools"
SOURCE_EXT = r"(?:js|mjs|rs|ps1|py)"
CITATION = re.compile(rf"`([\w./-]+\.{SOURCE_EXT}):(\d+)`")
ANCHORED = re.compile(rf"`([\w./-]+\.{SOURCE_EXT}):(\d+)` \(`([^`]+)`\)")


def _map_cards() -> list[Path]:
    return [p for p in MAP.rglob("*.md") if "_templates" not in p.parts]


def _run_tool(script: str, *args: str | Path) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, "-I", str(TOOLS / script), *map(str, args)],
        cwd=ROOT,
        capture_output=True,
        text=True,
        encoding="utf-8",
        timeout=60,
    )


def test_map_links_and_inputs_resolve() -> None:
    result = _run_tool("links.py", "map")
    assert result.returncode == 0, result.stdout + result.stderr
    assert " 0 broken" in result.stdout, result.stdout


def test_generated_index_is_current(tmp_path: Path) -> None:
    core = MAP / "objects" / "core"
    copy = tmp_path / "core"
    shutil.copytree(core, copy)
    result = _run_tool("index.py", copy)
    assert result.returncode == 0, result.stdout + result.stderr
    expected = (copy / "_index.md").read_text(encoding="utf-8")
    actual = (core / "_index.md").read_text(encoding="utf-8")
    assert actual == expected, "map/objects/core/_index.md ist veraltet: index.py erneut ausführen"


def test_every_citation_has_an_anchor() -> None:
    missing = []
    for card in _map_cards():
        text = card.read_text(encoding="utf-8")
        anchored = {(m.group(1), m.group(2)) for m in ANCHORED.finditer(text)}
        for m in CITATION.finditer(text):
            if (m.group(1), m.group(2)) not in anchored:
                missing.append(f"{card.relative_to(ROOT)}: {m.group(0)}")
    assert not missing, "Zitate ohne (`Anker`):\n" + "\n".join(missing)


def test_citation_anchors_still_exist_in_source() -> None:
    checked = 0
    errors = []
    for card in _map_cards():
        for m in ANCHORED.finditer(card.read_text(encoding="utf-8")):
            rel, line_no, anchor = m.group(1), int(m.group(2)), m.group(3)
            where = f"{card.relative_to(ROOT)}: {rel}:{line_no}"
            source = ROOT / rel
            if not source.is_file():
                errors.append(f"{where} – Datei fehlt")
                continue
            lines = source.read_text(encoding="utf-8").splitlines()
            checked += 1
            if not any(anchor in line for line in lines):
                errors.append(f"{where} – Anker `{anchor}` nicht mehr vorhanden")
            elif line_no > len(lines) or anchor not in lines[line_no - 1]:
                found = next(i for i, line in enumerate(lines, 1) if anchor in line)
                warnings.warn(f"{where}: Anker `{anchor}` steht jetzt in Zeile {found}", stacklevel=1)
    assert checked > 0, "keine Quellzitate in map/ gefunden"
    assert not errors, "\n".join(errors)


def test_agent_navigation():
    assert (ROOT / 'agent.md').stat().st_size < 9300
    for name in ('AGENTS.md', 'agent.md'):
        text = (ROOT / name).read_text(encoding='utf-8')
        links = re.findall(r'\[[^\]]+\]\(([^)]+)\)', text)
        assert links, name
        for link in links:
            if '://' not in link:
                assert (ROOT / link.split('#')[0]).exists(), (name, link)
