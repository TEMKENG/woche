# Architekturentscheidungen & Analysen

Dieser Bereich bündelt die historischen und aktuellen Grundsatzentscheidungen zur Architektur von `woche.`.

## Vorhandene Dokumente

- **[Synchronisierungsanalyse (Stufen 0–3)](../synchronization-analysis.md)** – Konfliktanalyse, feldweiser Merge, Grabsteine (`tombstones`) und lokale Shared-State-API.
- **[Lückenlotse – Team-Entscheidung](../lueckenlotse-team-entscheidung.md)** – Bewusste Abgrenzung von freien Lücken, Tageskapazität und ruhiger Darstellung ohne Karten-Überladung.
- **[Feature-Backlog & Multi-Agent-Runden 1–4](../feature-ideas.md)** – Vollständige Bewertungsmatrizen, umgesetzte Innovationen (*Fristen mit Kipppunkt*, *Sehendes Umplanen*, *Wiederkehr-Gedächtnis*, *Mehrwochen-Bugwellen-Simulator*) sowie zurückgestellte und verworfene Ideen.
- **[Desktop-, Android- & Weekly-Release-Setup](../developer/desktop-mobile-release.md)** – Tauri-v2-Integration unter Beibehaltung der 100 %-Datenkompatibilität zu `serve.ps1`.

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
