# Hinweise für alle Coding-Agenten

Gilt für das ganze Repository. Ziel: gleiche Arbeit mit möglichst wenig gelesenem Kontext.

1. **Nur [`agent.md`](agent.md) lesen**, dann über dessen Aufgaben-Router nur die genannten Dateien. Nicht `js/app.js`, `styles.css`, `CHANGELOG.md`, `docs/developer/code-reference/`, `package-lock.json`, Screenshots oder `node_modules` ganz einlesen.
2. **`js/app.js` und `styles.css` sind generiert.** Bearbeitet werden die Teile in `src/app/` und `src/styles/` (Symbolindex: [`src/INDEX.md`](src/INDEX.md)), danach `npm run build`. Große Dateien nur bereichsweise lesen (`grep -n`, dann gezielter Zeilenbereich).
3. **Gezielt prüfen:** `npm run test:affected` nennt die betroffenen pytest-Dateien; Ausgabe kurz halten (`-q -x`, bei Fehlern nur den Fehlerblock zeigen). Die volle Suite nur bei Kernänderungen an Zustand/Sync oder wenn ausdrücklich verlangt; die CI läuft sie ohnehin.
4. **`CHANGELOG.md`:** bei jeder Projektänderung einen knappen deutschen Eintrag unter `## [Unreleased]` (Ergebnis und Nutzen, keine Testfalllisten). Nur den Kopf bis zur ersten Version lesen: `sed -n '1,/^## \[0/p' CHANGELOG.md`.
5. **`agent.md` nachführen, wenn sich Struktur, Zuständigkeiten, Verträge oder Prüfbefehle ändern**; reine Fach-/UI-Änderungen brauchen dort keinen Eintrag. Kein Sitzungsprotokoll in `agent.md` – Verlauf steht in Git und im Changelog.
6. Eigener Branch aus `develop`, Conventional Commits, Autor ist die Git-Identität der Nutzerin bzw. des Nutzers, **nie ein KI-Name oder Co-Authored-By-Trailer**. Kein Commit/Push/Merge/Release ohne Auftrag. Fremde Änderungen nicht überschreiben oder mitcommitten.
7. Feature-Discovery: gefundene futuristische Ideen mit Titel + 1–2 Sätzen in [docs/feature-ideas.md](docs/feature-ideas.md) anhängen (nur das Ende der Datei lesen).

**Besonders wichtig:** Gemeinsames Dokument und Geräte-Timer trennen, Tombstones/ETag-Merge/Schema-v1-Kompatibilität bewahren. Tests nie gegen die echte Nutzer-`state.json`. Details: [docs/developer/vertraege.md](docs/developer/vertraege.md).

Wiederkehrende Abläufe: [Änderung umsetzen](skills/woche-aenderung/SKILL.md), [Cloud ↔ Gerät](skills/woche-cloud-geraet/SKILL.md), [Tagesabschluss](skills/woche-tagesabschluss/SKILL.md), [Neues Feld / Schema](skills/woche-schema-feld/SKILL.md), [Ansicht / Dialog](skills/woche-ansicht-dialog/SKILL.md), [Release](skills/woche-release/SKILL.md), [Sync-Fehlersuche](skills/woche-sync-debug/SKILL.md). Vor der passenden Aufgabe die jeweilige Datei lesen und befolgen.
