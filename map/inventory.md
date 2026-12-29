# Inventar — Repositorybereiche und bekannte Abhängigkeiten

Stand der Git-Basis `b44f56d`; Datum jeweils letzter Commit im Bereich, nicht Zeitpunkt einer tiefen Inhaltsprüfung. Inventar aus `git ls-files`, Git-Log und ausgewählten direkten Schnittstellen. Die Zuordnung beschreibt überwiegende Rollen, nicht jeden Dateiinhalt; nicht untersuchte Dateien sind nicht als tot eingestuft. Keine Quelle wurde verschoben. Externe Verbraucher sind unbekannt und vor Umzügen beim Eigentümer abzufragen.

| Bereich | Rolle nach ICM | Letzte Änderung | Bekannte interne Verbraucher / Verweise |
|---|---|---|---|
| `AGENTS.md`, `agent.md` | Catalog und bestehende Verträge | 2026-12-05 / 2026-12-06 | Agenteneinstieg und Pflegepflichten; zusätzliche Map-Routen auf diesem Branch. |
| `index.html`, `styles.css`, Root-Assets | Product: Anwendungsoberfläche | 2026-11-28 | Browser und `scripts/prepare-frontend.mjs`, Tauri-Frontend. |
| `js/` | Product: Controller und Fachmodule | 2026-11-28 | `index.html`, Modulimports, `windows/serve.ps1`-Whitelist, Frontend-Kopie, Tests. |
| `windows/serve.ps1`, Windows-Start-/Stopp-Skripte | Product: Server und Bedienwerkzeuge | 2026-11-28 (`windows/serve.ps1`) | Startskripte, Browser-HTTP, Server-/Browsertests. |
| `src-tauri/` | Product und Build-Konfiguration | 2026-11-28 | Tauri-Build, `package.json`, Frontend-Vorbereitung, native Storage-Tests; Icons/Installer nicht einzeln untersucht. |
| `scripts/` | Factory: Build-, Doku- und Releasewerkzeuge | 2026-11-28 | npm-Skripte, Workflows, Entwicklerdoku; Ausgaben und Seiteneffekte in `scripts/CONTEXT.md`. |
| `tests/` | Factory: Prüfungen; Berichte/Screenshots als Ergebnisartefakte | 2026-12-06 | Pytest, npm-Lint und CI; Testserver nutzt temporäres Datenverzeichnis. |
| `docs/`, `README.md`, `CHANGELOG.md` | Factory/Referenz und Änderungshistorie; teils generierte Referenz | 2026-12-06 (`docs/`) | `zensical.toml`, Generator, interne Markdown-Links und Menschen. |
| `.github/`, `package*.json`, `zensical.toml`, Root-Konfiguration | Factory: CI, Abhängigkeiten, Build und Dokumentation | 2026-12-06 (`.github/`), 2026-12-05 (`package.json`) | GitHub, npm, Zensical und Tauri; genaue Aufrufer vor Änderungen prüfen. |
| Versionierte Berichte/Assets | Product bzw. Referenz; Herkunft/Nutzung nicht abschließend geprüft | nicht einzeln erhoben | Nicht als dead markieren oder entfernen. `combined_readme.md` wurde vom Eigentümer bewusst entfernt. |
| Ignorierte Verzeichnisse (`dist/`, `site/`, `.venv/`, `node_modules/`, Tauri-Generiertes, Caches) | lokale Abhängigkeiten und Build-/Prüfprodukte | nicht über Git bestimmbar | lokale Tools und Builds; unangetastet lassen. |

Die geplante Karte ist eine zusätzliche Ablage, keine Migration: alter Pfad = neuer Pfad für alle bestehenden Dateien. Ein Umzug erfordert gesonderten Vorschlag mit konkreten internen und externen Referrern, Kollisionsprüfung, Freigabe und Paritätsprüfung.
