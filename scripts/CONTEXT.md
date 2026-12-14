# scripts — Repositorywerkzeuge pflegen

## Inputs
- Working (this run): `./` (nur das betroffene Werkzeug).
- Reference (nur bei Bedarf): `../AGENTS.md`
- Reference (nur bei Bedarf): `../agent.md`
- Reference (nur bei Bedarf): `../package.json`
- Reference (nur bei Bedarf): `../docs/developer/extending-and-workflow.md`

Nicht alle generierten Ausgaben oder Abhängigkeiten einlesen.

## Process
1. Bei fehlenden Eingaben stoppen; Aufrufer, Schreibziele und Git-Status prüfen.
2. Betroffenes Werkzeug und direkte Schnittstellen ändern. `prepare-frontend.mjs` ersetzt `dist/` und kann Cargo-Version anpassen; `generate-api-docs.mjs` schreibt Code-Referenzen; `bump-version.mjs` schreibt Paket- und Cargo-Version; `changelog-day.mjs` schließt Unreleased ab und schreibt Changelog und Versionen (`--dry-run` als Vorschau). Keine dieser Ausgaben ohne passenden Auftrag verändern.
3. `agent.md` und `CHANGELOG.md` im selben Änderungssatz nachführen; Tages- und Release-Regeln beachten.

## Outputs
- Betroffene Werkzeuge und zugehörige Tests/Dokumentation; Versionen und generierte Dateien nur bei passendem Auftrag.

## Check
Eine Person prüft Änderungen und Schreibeffekte gegen die direkten Aufrufer und passende Tests, insbesondere `tests/test_changelog_day.py` bei Tagesabschluss; ausgeführte und ausgelassene Prüfungen berichten.
