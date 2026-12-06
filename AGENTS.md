# Hinweise für alle Coding-Agenten

Gilt für dieses gesamte Repository. Die [ICM-System-Map](map/AGENTS.md) führt zu belegten Kernkarten und dem Impact-Index.

1. **Zuerst [`agent.md`](agent.md) lesen.** Sie ist die kompakte Repository-Landkarte. Nicht routinemäßig alle Quellen, Abhängigkeiten, generierten Dateien oder Binärassets erneut einlesen.
2. Git-Status/Branch und Aktualität seit der letzten Pflege prüfen; anschließend nur auftragsrelevante Quellen und direkte Schnittstellen lesen. Bei Widersprüchen gilt der Code, die Landkarte korrigieren. Eine ausdrücklich verlangte neue Tiefenprüfung nicht als durch diese Zusammenfassung erledigt behaupten.
3. **Bei jeder Änderung an Code, Markup/Inhalten, Styles, Konfiguration, Build, Workflows oder Tests `agent.md` im selben Änderungssatz inhaltlich aktualisieren.** Betroffene Zuständigkeiten, Datenflüsse, Verträge und Prüfbefehle nachführen; bei unveränderter Architektur mindestens „Letzte Pflege“ knapp erneuern. Kein Code-Commit ohne diese Pflege.
4. **`CHANGELOG.md` bei jeder Projektänderung im selben Änderungssatz pflegen.** Einen knappen deutschen Eintrag unter `## [Unreleased]` ergänzen, sobald sich Produktverhalten, Oberfläche, Daten, Sicherheit, Leistung, Tests, Abhängigkeiten, Build/CI oder Entwicklerdokumentation ändern. Ergebnis und Nutzen nennen, keine Implementierungs- oder Testfalllisten. PR-/Commit-Verweise nach den Regeln in `CHANGELOG.md` ergänzen; keine Version oder Release-Überschrift manuell vorziehen.
5. Die projektspezifischen Sicherheits-, Daten- und Prüfregeln in `agent.md` sowie vorhandene Contributor-Regeln beachten. Bestehende Nutzeränderungen nicht überschreiben, zurücksetzen oder ungefragt mitcommitten. Auf einem eigenen Arbeitsbranch arbeiten; kein Commit/Push/Merge/Deployment ohne Auftrag.
6. Dokumentation knapp und aktuell halten, kein wachsendes Sitzungsprotokoll. Detailwissen nur in `agent.md` bzw. verlinkten Fachdokumenten pflegen, nicht hier duplizieren. Ausgeführte und nicht ausgeführte Prüfungen ehrlich benennen.

**Besonders wichtig:** Gemeinsames Dokument und Geräte-Timer trennen, Tombstones/ETag-Merge/Schema-v1-Kompatibilität bewahren. Tests niemals gegen die echte Nutzer-`state.json` ausführen; Browser- und Tauri-Store müssen kompatibel bleiben.
