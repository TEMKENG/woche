---
name: woche-tagesabschluss
description: Tagesabschluss (Version pro Übernahmetag) und Release-Vorbereitung für woche. nach dem dokumentierten Weg durchführen.
---

# Tagesabschluss / Release

Regeln: eine Version pro Übernahmetag, Version nur in `package.json`, Verweise auf Commits statt Branches. Nichts pushen, mergen oder veröffentlichen ohne ausdrückliche Zustimmung.

1. `git switch develop && git pull --ff-only`; `git log --first-parent --oneline -10` zeigt die Merges des Tages.
2. Vorschau: `npm run changelog:day -- --dry-run` (Version, Datum, Commits). Bei leerem Unreleased passiert nichts.
3. Gab es heute schon einen Abschnitt (zweite Übernahme am selben Tag): **keine** neue Version. Unreleased-Einträge von Hand in den bestehenden Tagesabschnitt verschieben, dann `npm run changelog:day -- --links-only`.
4. Sonst: Branch `docs/day-release-JJJJ-MM-TT`, `npm run changelog:day` (schreibt `CHANGELOG.md`, `package.json`, `src-tauri/Cargo.toml`, Lockdateien prüfen mit `git diff --stat`).
5. Prüfen: `python -m pytest tests/test_changelog_day.py -q -x`.
6. Nur auf Auftrag: Commit `chore(release): Tagesabschluss X.Y.Z` (Identität der Nutzerin/des Nutzers, keine KI-Trailer). PR nach `develop` erst nach Zustimmung; mit Merge-Commit mergen, nicht squashen.
7. Release: `.github/workflows/release.yml` (sonntags 19:00 UTC oder `workflow_dispatch`) veröffentlicht die Version aus `package.json` und erhöht sie nicht. Ist Tag `vX.Y.Z` schon vorhanden, entfällt er. Nur nach ausdrücklicher Freigabe auslösen; keine Signaturschlüssel ausgeben.

Optionen von `changelog:day`: `--date JJJJ-MM-TT`, `--minor`, `--major`, `--links-only`.

[Projektverträge](../../docs/developer/vertraege.md)
