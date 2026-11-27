"""CHANGELOG nach Version und Übernahmetag (scripts/changelog-day.mjs).

Jeder Tag mit Übernahmen in develop erhöht X.Y.Z auf X.Y.(Z+1); Einträge
verweisen auf Commits, nicht auf Branches. Die Tests arbeiten auf Kopien
und fassen CHANGELOG.md und package.json des Repositorys nicht an.
"""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

from conftest import ROOT

SCRIPT = ROOT / "scripts" / "changelog-day.mjs"
REPO = "https://github.com/TEMKENG/woche"

CHANGELOG = """# Changelog

Kopf.

---

## [Unreleased]

### Added
- **Neues Ding** (#40, [`abc1234`]): beschrieben.

---

## [0.1.0] – 2026-11-25

Übernommen in `develop`: [`758302e`] (#37).

### Added
- Alt.

<!-- Commit-Links (von `npm run changelog:day` gepflegt) -->
[`758302e`]: https://github.com/TEMKENG/woche/commit/758302e
"""


def run(tmp_path: Path, *args: str, changelog: str = CHANGELOG, version: str = "0.1.0") -> tuple[subprocess.CompletedProcess, str, str]:
    changelog_file = tmp_path / "CHANGELOG.md"
    package_file = tmp_path / "package.json"
    cargo_file = tmp_path / "Cargo.toml"
    changelog_file.write_text(changelog, encoding="utf-8")
    package_file.write_text(json.dumps({"name": "woche", "version": version}), encoding="utf-8")
    cargo_file.write_text('[package]\nname = "woche"\nversion = "0.1.0"\n', encoding="utf-8")
    result = subprocess.run(
        ["node", str(SCRIPT), "--changelog", str(changelog_file), "--package", str(package_file),
         "--cargo", str(cargo_file), "--repo", REPO, "--no-git", *args],
        capture_output=True, text=True, encoding="utf-8", timeout=60)
    assert result.returncode == 0, result.stderr
    return result, changelog_file.read_text(encoding="utf-8"), json.loads(package_file.read_text(encoding="utf-8"))["version"]


def test_a_day_raises_the_last_number_and_becomes_a_section(tmp_path):
    result, text, version = run(tmp_path, "--date", "2026-11-28")
    assert version == "0.1.1"
    assert 'version = "0.1.1"' in (tmp_path / "Cargo.toml").read_text(encoding="utf-8")
    assert "## [0.1.1] – 2026-11-28" in text
    # Unreleased is empty again and sits above the new day.
    assert text.index("## [Unreleased]") < text.index("## [0.1.1]") < text.index("## [0.1.0]")
    unreleased = text[text.index("## [Unreleased]"):text.index("## [0.1.1]")]
    assert "Noch nichts übernommen." in unreleased and "Neues Ding" not in unreleased
    assert "- **Neues Ding** (#40, [`abc1234`])" in text[text.index("## [0.1.1]"):text.index("## [0.1.0]")]
    assert result.stdout.strip() == "0.1.1 – 2026-11-28"


def test_every_commit_reference_gets_a_link(tmp_path):
    _, text, _ = run(tmp_path, "--date", "2026-11-28")
    assert f"[`abc1234`]: {REPO}/commit/abc1234" in text
    assert text.count("[`758302e`]: ") == 1  # existing definitions are not duplicated


def test_next_day_continues_counting(tmp_path):
    _, text, _ = run(tmp_path, "--date", "2026-11-28")
    text = text.replace("Noch nichts übernommen.", "### Fixed\n- Zweiter Tag (#41, [`def5678`]).", 1)
    _, text, version = run(tmp_path, "--date", "2026-11-29", changelog=text, version="0.1.1")
    assert version == "0.1.2"
    assert re.findall(r"^## \[([^\]]+)\]", text, re.M) == ["Unreleased", "0.1.2", "0.1.1", "0.1.0"]


def test_empty_unreleased_changes_nothing(tmp_path):
    empty = CHANGELOG.replace("### Added\n- **Neues Ding** (#40, [`abc1234`]): beschrieben.", "Noch nichts übernommen.")
    result, text, version = run(tmp_path, "--date", "2026-11-28", changelog=empty)
    assert version == "0.1.0" and text == empty
    assert "keine neue Version" in result.stdout


def test_minor_is_a_deliberate_step(tmp_path):
    _, text, version = run(tmp_path, "--date", "2026-11-28", "--minor")
    assert version == "0.2.0" and "## [0.2.0] – 2026-11-28" in text


def test_repository_changelog_is_consistent():
    """The real CHANGELOG: one version per day, strictly rising, newest first, every commit linked, no branch names."""
    text = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    sections = re.findall(r"^## \[(\d+)\.(\d+)\.(\d+)\] – (\d{4}-\d{2}-\d{2})$", text, re.M)
    assert sections, "no versioned sections"
    versions = [tuple(map(int, s[:3])) for s in sections]
    dates = [s[3] for s in sections]
    assert versions == sorted(versions, reverse=True) and len(set(versions)) == len(versions)
    assert dates == sorted(dates, reverse=True) and len(set(dates)) == len(dates)
    package_version = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    assert ".".join(map(str, versions[0])) == package_version
    used = set(re.findall(r"\[`([0-9a-f]{7,40})`\](?![:(])", text))
    defined = set(re.findall(r"^\[`([0-9a-f]{7,40})`\]:", text, re.M))
    assert used <= defined, f"commits without link: {sorted(used - defined)}"
    assert not re.search(r"`(feat|fix|docs|refactor|feature|chore|perf|ui)/[a-z0-9-]+`", text), "branch names instead of commits"
