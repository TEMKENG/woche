---
name: woche-aenderung
description: Eine Fach-, UI- oder Bugfix-Änderung im woche.-Repository mit minimalem Kontext umsetzen, prüfen und committen.
---

# Änderung in woche. umsetzen

Bereichsverträge nach ICM-Muster (Inputs/Process/Outputs/Check): `src/CONTEXT.md`, `scripts/CONTEXT.md`, `docs/CONTEXT.md`; Sync-Grenzen und Impact-Index in `map/AGENTS.md`. Nur den Vertrag des betroffenen Bereichs lesen.

1. `git status -sb`; Branch aus `develop` anlegen (`feat/…`, `fix/…`, `refactor/…`, `docs/…`).
2. `agent.md` lesen (nur diese Datei), im Aufgaben-Router die Zeile zur Aufgabe wählen.
3. Ort finden: `grep -n "<Funktion|Klasse|id>" src/INDEX.md src/app/*.js src/styles/*.css js/*.js`. Dann nur den gefundenen Bereich lesen (z. B. 80 Zeilen um den Treffer). Nie `js/app.js` oder `styles.css` öffnen – generiert.
4. Im Teil ändern. Danach `npm run build` (schreibt `js/app.js`, `styles.css`, `src/INDEX.md`).
5. Prüfen: `npm run lint` und den von `npm run test:affected` ausgegebenen pytest-Befehl. Bei Fehlern nur `| tail -40` ansehen, gezielt die fehlgeschlagene Datei erneut laufen lassen.
6. `CHANGELOG.md`: einen deutschen Satz unter `## [Unreleased]` im passenden Abschnitt (*Added/Changed/Fixed/…*). Kopf lesen mit `sed -n '1,/^## \[0/p' CHANGELOG.md`.
7. `agent.md` nur anfassen, wenn sich Struktur, Zuständigkeit, Vertrag oder Prüfbefehl geändert hat.
8. Vor dem Commit Doku-Bedarf gemäß `AGENTS.md` prüfen: betroffene Seiten und Navigation bei Bedarf im selben PR aktualisieren. Nach Codeänderungen `npm run docs:api` ausführen und geänderte Referenzen mitliefern. Doku mit `python -m mkdocs build --strict` prüfen.
9. Nur auf Auftrag: Commit im Conventional-Commit-Format mit der Git-Identität der Nutzerin/des Nutzers; keine KI-Namen oder `Co-Authored-By`-Trailer. Push/PR/Merge nur auf ausdrücklichen Auftrag.

Bericht: geänderte Teile, ausgeführte und nicht ausgeführte Prüfungen.

[Projektverträge](../../docs/developer/vertraege.md)
