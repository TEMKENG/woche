# woche. — Repository-Landkarte für Agenten

Pflegeregeln: [AGENTS.md](AGENTS.md). Diese Datei bewusst kurz halten (< 9.300 Bytes); Detailverträge stehen in [docs/developer/vertraege.md](docs/developer/vertraege.md).

## Produkt und Stack

Local-First-Wochenplanung: Aufgaben/Serien, Zeiterfassung/Fokus, Kalender, Rückblick, Ideen/Ziele, deterministische Planungsassistenten. Native HTML/CSS/**ES-Module ohne Framework** (`npm run build` verkettet App/CSS und bündelt `src/validation.js` → `js/validation.js` sowie `src/rich-editor.js` → `js/rich-editor.js` per esbuild). Zwei Betriebswege: **PowerShell-HTTP-Server** (`windows/serve.ps1`) für Browser oder **Tauri-v2/Rust** für Desktop/Android. Keine Cloud/Accounts/LLM; Daten bleiben lokal.

## Aufgaben-Router: was lesen, was prüfen

| Aufgabe | Lesen (nur das) | Prüfen |
|---|---|---|
| UI/Optik einer Ansicht | Zeile in `src/INDEX.md` → passender Teil in `src/styles/`, ggf. Render-Teil in `src/app/` | `npm run build`, `npm run test:affected` |
| Verhalten/Bugfix im Controller | `src/INDEX.md` → betroffener Teil in `src/app/`; reines Fachmodul in `js/` direkt | `npm run build`, `npm run test:affected` |
| Reines Fachmodul (`js/goals.js` usw.) | das Modul + seine Testdatei | `python -m pytest tests/test_<modul>.py -q -x` |
| Neues Feld / Schema | [Neues Feld / Schema](skills/woche-schema-feld/SKILL.md) | volle Suite |
| Ansicht / Dialog | [Ansicht / Dialog](skills/woche-ansicht-dialog/SKILL.md) | Build + betroffene Tests |
| Release | [Release](skills/woche-release/SKILL.md) | Build-Check, Lint, Secret-Scan |
| Sync-Fehlersuche | [Sync-Fehlersuche](skills/woche-sync-debug/SKILL.md) | Merge-Tests |
| Neues JS-Modul | Abschnitt „Erweiterungs-Regeln“ in `vertraege.md` | `tests/test_server.py` + Modultest |
| Server/Store | `windows/serve.ps1` bzw. `src-tauri/src/{storage,phone}.rs` bereichsweise | `npm run test:affected`; `cargo test --lib` |
| Tagesabschluss | [Tagesabschluss](skills/woche-tagesabschluss/SKILL.md) | `tests/test_changelog_day.py` |
| Dokumentation | `docs/CONTEXT.md`, betroffene Seite und `zensical.toml` | `zensical build --strict --clean` |

## Datei-Landkarte

| Pfad | Zuständigkeit |
|---|---|
| `AGENTS.md` | Repositoryweite Agentenregeln, einschließlich der Pflicht zu knappen Changelog-Einträgen. |
| `index.html` | Echter UI-DOM, Dialoge, inline SVG-Sprite (81 KB: nur per `grep -n 'id="…"'` und Zeilenbereich lesen). |
| `src/styles/NN-*.css` → `styles.css` | Designsystem in 35 Teilen (Tokens in `01-basis-und-tokens.css`, Responsive in `10-responsive.css`); `styles.css` ist generiert. |
| `js/boot-check.js` | Klassischer Boot-/Modullade-Check vor ES-Modul `js/app.js`. |
| `src/app/NN-*.js` → `js/app.js` | Controller in 41 Teilen (Imports `00-kopf.js`, Zustand/Speichern `01a`/`01b`, Views `04`–`17`, Ziele `23a`–`23c`, Dialoge `25`–`29`, Events `31a`–`31c`, Init `32`). `js/app.js` ist generiert (`npm run build`). |
| `src/CONTEXT.md` | ICM-Bereichsvertrag für die Quellteile (Inputs/Process/Outputs/Check). |
| `src/INDEX.md` | Generierter Symbolindex: Funktion bzw. CSS-Abschnitt → Teil-Datei. |
| `scripts/build-bundles.mjs`, `scripts/affected-tests.mjs` | Bündel bauen/prüfen (`--check` in Hook und CI); betroffene Tests zu einer Änderung vorschlagen. |
| `src/validation.js`, `js/state-model.js` | Statusprädikate, normalizeDependsOn, Schema/Seed/Normalisierung, Kategorien, bekannte Felder, Legacy-Zeitbuchungsmigration, Goal-Referenzen und `passThrough`. |
| `js/sync-merge.js` | `meta`/Revisionen, feldgenauer Record-/Occurrence-Merge, Tombstones, Gerätefelder, Shared-Dokument/Fingerprint. |
| `js/shared-store.js` | Gemeinsames Transportinterface: HTTP `/api/state`/Backups **oder** native Tauri-IPC; besitzt ETag, keine Fach-Mergelogik. |
| `js/time-entries.js`, `js/day-clock.js` | Buchungen/Summen/Mitternachtssplit und Tageswechsel bei Timeout/Resume. |
| `js/{calendar,recurrence,date-utils}.js` | Feste Uhrzeiten/flexible Aufgaben, Serientermine/Overrides und lokale Kalendertagsarithmetik. |
| `js/focus-policy.js`, `js/category-search.js` | Zentrale „Fokus nur heute“-Regel und `#Kategorie`-Suche. |
| `js/{quick-entry,ideas,goals}.js` | Schnellzeile, Ideen-Inbox, Idee→Ziel→Aufgaben (inkl. `ideaId`/ungeplante Entwürfe) und abgeleiteter Ziel-Fortschritt. |
| `js/insights.js` | Kalibrierung, Zeitfaktor, Kapazität/Forecast, deterministische Monte-Carlo-Prognose. |
| `js/{free-time,availability,day-band,ics-bridge,focus-resonance}.js` | Lückenlotse, Kalender-Profile/Abwesenheiten, Tagesband mit Passform-Echo, lokale ICS-Termin-Brücke und Energie-/Fokus-Resonanz. |
| `js/schema-registry.js` | Zentrale Schema-Registry (Feldlisten, Dialogfelder, Konflikt-Labels, Vorwärtskompatibilität). |
| `js/{deadline,leftover-triage,plan-impact}.js` | Frist-Kipppunkte, Weichenstellung, gemeinsamer Planungskontext und Sehendes Umplanen. |
| `js/goal-dashboard.js`, `js/goal-dashboard-view.js` | Zielcockpit: Kennzahlen, Verlauf, Abhängigkeitsgraph und Markup. |
| `js/{rhythm-memory,bow-wave,goal-runway}.js` | Wiederkehr-Gedächtnis, Vorwärtssimulation/Wellenbrecher und Ziel-Flugbahn/EDF-Vorrats-Allokator; reine Ableitung ohne eigenen Persistenz-Server. |
| `js/leporello.js` | Wochen-Leporello: Spalten-Faltung, Grid-Spur-Berechnung und Schätzungs-Schrittweite (gerätelokal in `woche.leporello.v1`). |
| `js/release-check.js` | Versionshinweis und Android-APK-Link; `tests/test_release_check.py`. |
| `js/utils.js` | Kleine gemeinsame Primitives, HTML-Escaping/IDs. |
| `windows/serve.ps1` | Loopback-TcpListener: Asset-Whitelist, Host-/Origin-/Headerprüfung, Shared-State-/Backup-API, Health/Shutdown, atomische Dateien. |
| `windows/{start.bat,start-hidden.vbs,beenden.*,autostart*}` | Windows-Start, sauberes Beenden und Autostart für Browserbetrieb. |
| `src-tauri/src/{lib,main}.rs` | Tauri-Boot, Datenpfad, verwalteter StateStore, IPC, Desktop-Process-/optionales Updater-Plugin. |
| `src-tauri/src/phone.{rs,html,js}`, `src/app/30-handysitzung.js` | Temporärer QR-Zugang für Tagesaufgaben über den Desktop-Controller, Tests in `tests/test_phone_and_notes.py`. |
| `src-tauri/src/storage.rs` | Native Parität zum PowerShell-Store: ETags, atomisches Schreiben, Validierung, Backups/Rotation und Storage-Tests. |
| `src-tauri/tauri.conf.json`, `src-tauri/capabilities/` | Desktop-/Mobile-Konfiguration, CSP, Fenster, Updater, Bundle-/Berechtigungsgrenzen. |
| `scripts/prepare-frontend.mjs` | Kopiert Frontend nach `dist/` und synchronisiert Cargo-Version aus `package.json`; kein Bundler. |
| `scripts/{generate-api-docs,bump-version,changelog-day}.mjs` | Generierte API-/Code-Doku, Versions-/Tagesrelease-Werkzeuge. |
| `tests/` | Echte App-/Modul-/Sync-/Server-/Featuretests, Lintconfig, Performance-/Audit-/Screenshot-Werkzeuge. |
| `docs/user/`, `docs/developer/` | Bedienung, Architektur/Datenmodell, Sync, Tests, Erweiterungs-/Releaseworkflow; `code-reference/` teils generiert. |
| `docs/feature-ideas.md`, `CHANGELOG.md` | Kompakter Feature-Katalog (nur Name, Beschreibung, Problem, Szenarien) und knappe Unreleased-/Release-Änderungen. |
| `docs/features/` | **Für Agenten nicht lesen!** Ausführliche Feature-Seiten mit Screenshots für Endanwender. |
| `map/` | ICM-Teilkarte (Kernkarten, Impact-Index, generierter Index, Link-/Index-Werkzeuge); geprüft durch `tests/test_system_map.py`. |
| `.github/workflows/{quality,release}.yml` | Windows-Qualität inkl. native Speicher- und Handyzugriffstests bei Code-PRs nach `main` oder manuell; Desktop-/Android-/Weekly-Release. |
| `.github/workflows/docs.yml` | API-Referenz automatisch erzeugen und mit Zensical strikt prüfen; Push nach `develop` (oder manuell) veröffentlicht `site/` über GitHub Pages (Quelle „GitHub Actions“). |

## Prüfbefehle

```bash
npm run build            # src/ → js/app.js, styles.css, src/INDEX.md
npm run docs:api         # Referenzen nach Codeänderungen aktualisieren
npm run build:check      # in Pre-Commit-Hook und CI
npm run test:affected    # schlägt pytest-Dateien zur aktuellen Änderung vor
npm run test:smoke       # test_flows + test_server
npm run lint && npm run secret-scan
python -m pytest tests -q            # volle Suite nur bei Kernänderungen
cargo test --manifest-path src-tauri/Cargo.toml --lib
```

Testumgebung: `tests/conftest.py` startet `windows/serve.ps1` mit Temp-Datenordner; Browser über `WOCHE_BROWSER` (`msedge`, unter Linux `chrome`). Linux braucht `pwsh`. `tests/test_shared_state.py` scheitert unter Linux bekanntermaßen (nicht als Regression werten). Lint meldet Zeilen in `js/app.js`: über `src/INDEX.md` bzw. `grep -n` im Teil zurückfinden.

## Arbeitsweise mit wenig Kontext

- Erst `grep -n` / `src/INDEX.md`, dann nur 40–150 Zeilen lesen. Nie ganze Bündel, Lockdateien oder generierte Doku ausgeben.
- `git diff` zeigt die Bündel nicht (`-diff` in `.gitattributes`); Änderungen sind in `src/` sichtbar.
- Testausgaben kürzen (`-q -x`, bei Fehlern `| tail -40`). Screenshots nur bei UI-Abnahme und dann gezielt einzelne.
- Neue Aufgabe = neuer Agenten-Thread; lange Threads lesen bei jedem Schritt den ganzen bisherigen Verlauf erneut.
