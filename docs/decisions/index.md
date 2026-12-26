# Architekturentscheidungen & Analysen

Dieser Bereich bündelt die historischen und aktuellen Grundsatzentscheidungen zur Architektur von `woche.`.

## Vorhandene Dokumente

- **[Feature-Katalog (kompakt)](../feature-ideas.md)** – Status, Beschreibung, gelöstes Problem, Nutzungsszenarien und Innovationsmatrix (ohne Machbarkeitsspalte).
- **[Persistenz & Synchronisierung](../developer/persistence-and-synchronization.md)** – Konfliktanalyse, feldweiser Merge, Grabsteine (`tombstones`) und lokale Shared-State-API (Stufen 0–2).
- **[Desktop-, Android- & Weekly-Release-Setup](../developer/desktop-mobile-release.md)** – Tauri-v2-Integration unter Beibehaltung der 100 %-Datenkompatibilität zu `windows/serve.ps1`.

## Verbindliche Dokumentationsregeln

| Information | Zuständiger Bereich |
|---|---|
| Projektübersicht & Einstieg | `README.md` |
| Benutzeranleitungen | `docs/user/` |
| Architektur & technische Details | `docs/developer/` |
| Generierte API- & Code-Referenz | `docs/developer/code-reference/` |
| Architekturentscheidungen | `docs/decisions/` |
| Feature-Backlog | `docs/feature-ideas.md` |
| Änderungshistorie | `CHANGELOG.md` |
