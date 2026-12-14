# Entwicklerdokumentation für `woche.`

Technischer Einstieg für `woche.`: native ES-Module, lokal eingebettete Validierung und zwei Betriebswege (PowerShell-Server oder Tauri).

---

## Dokumente im Überblick

| Dokument | Inhalt |
|---|---|
| [Entwicklungsumgebung](development-setup.md) | Voraussetzungen, Node.js & Python einrichten, lokaler Start, Umgebungsvariablen und Befehle |
| [Architektur & Projektstruktur](architecture.md) | Gesamtarchitektur, Mermaid-Diagramm, Modulübersicht (19 ES-Module unter `js/`), Kernprinzipien und Dateistruktur |
| [Technische Verträge](vertraege.md) | Schema v1, Gerätezustand, Sync und Erweiterungsregeln |
| [Datenmodell & Migrationen](data-model.md) | JSON-Schema (`tasks`, `sessions`, `ideas`, `meta`, `tombstones`), gerätelokaler Zustand, 15 Kategorien, `normalizeState` und `passThrough` |
| [Persistenz & Synchronisierung](persistence-and-synchronization.md) | `localStorage`, gemeinsame lokale Datei (`state.json`), ETag/`If-Match`, `412`, feldbasierter Merge, Grabsteine, Dialog-Konflikte und Backups |
| [Lokale Server-API](api-reference.md) | `serve.ps1`-Endpunkte, Datei-Whitelist, Sicherheitsmodell (Host, Origin, `X-Woche-Client`, CSP, Limits) |
| [Testing & CI/CD](testing-and-ci.md) | pytest, Playwright (Edge/Chrome), ESLint, Secretlint, PSScriptAnalyzer, GitHub Actions, Mehr-Tab-/Mehrbrowser-Tests und Screenshot-Skript |
| [Code- & API-Referenz](code-reference/index.md) | Automatisch generierte Modul-, Funktions- und Dateireferenz (`npm run docs:api`) für JavaScript, Rust, PowerShell und Python |
| [Desktop-, Android- & Weekly-Release (Tauri v2)](desktop-mobile-release.md) | Tauri-v2-Architektur, lokaler Build für Windows/macOS/Linux/Android, Auto-Updater-Signing und wöchentlicher GitHub-Release-Workflow |
| [Erweitern & Entwicklungsworkflow](extending-and-workflow.md) | Praxisbeispiele (neues Modul, Aufgabenfeld, Tests, Docs) sowie Branch-Konventionen, Pull Requests, Review und CHANGELOG-Pflege |
| [Designsystem](design-system.md) | Tokens, Regeln für feste Flächen, Kopfgrammatik, Touch-Trefferflächen, Bewegung, Prüfung |
| [Performance-Bericht](performance-report.md) | Messaufbau, Vorher/Nachher mit 1 Jahr Daten, Engpässe, Maßnahmen und offene Potenziale |
| [Technische Einschränkungen & Befunde](technical-limitations.md) | Bekannte technische Grenzen, offene `xfail`-Befunde (`B06`–`B20`) und Architekturgrenzen |

---

## Weitere technische Referenzen

- **[CHANGELOG.md](https://github.com/TEMKENG/woche/blob/develop/CHANGELOG.md)** — chronologische Änderungshistorie mit PR-Referenzen und technischen Details
- **[docs/feature-ideas.md](../feature-ideas.md)** — langfristiges Produktideen-Backlog mit Multi-Agent-Analysen und Bewertungsmatrizen
- **[docs/synchronization-analysis.md](../synchronization-analysis.md)** — historische Analyse und Stufenplan der Synchronisierung (Stufen 0–3)
- **[docs/lueckenlotse-team-entscheidung.md](../lueckenlotse-team-entscheidung.md)** — Architekturentscheidung zum Lückenlotsen
- **[tests/BERICHT.md](https://github.com/TEMKENG/woche/blob/develop/tests/BERICHT.md)** — historisches Qualitäts-Audit (Befunde B01–B22, FMEA)

---

## Dokumentationsregeln (Single Source of Truth)

Um Vermischungen und doppelte Informationsquellen dauerhaft zu vermeiden, gilt für alle künftigen Änderungen:

| Art der Information | Verbindlicher Ablageort |
|---|---|
| Projektübersicht & Einstiegslinks | `README.md` (kompakt) |
| Benutzeranleitungen & Feature-Beschreibungen für Anwender | `docs/user/` |
| Screenshots der Benutzeroberfläche | `docs/user/assets/screenshots/` |
| Technische Architektur, Datenmodell, Sync, API, Tests, Workflow | `docs/developer/` |
| Chronologisches Änderungsprotokoll | `CHANGELOG.md` |
| Produktideen-Backlog & Entscheidungsdokumente | `docs/` |

- **Neue oder geänderte Benutzerfunktionen** → `docs/user/` aktualisieren (ohne technischen Jargon).
- **UI-Änderungen** → Screenshots über `tests/readme_screenshots.py` neu erzeugen.
- **Architektur-, Schema-, API- oder CI-Änderungen** → `docs/developer/` aktualisieren.
- **Jede wesentliche Änderung** → unter `Unreleased` in `CHANGELOG.md` dokumentieren.
