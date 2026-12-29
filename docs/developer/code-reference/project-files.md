# Projektdateien-Referenz

Vollständige Übersicht aller relevanten Quelldateien, Skripte, Konfigurationen und Workflows von `woche.`.

| Datei / Bereich | Architekturbaustein | Zweck & Verantwortungsbereich |
|---|---|---|
| `index.html` | Frontend-Shell | Semantische HTML5-Struktur für alle 6 Ansichten (Tag, Woche, Kalender, Rückblick, Ideen, Ziele), SVG-Icon-Sprite und Dialoge (`#taskDialog`, `#ideaDialog`, `#goalDialog`, `#moveDialog`). |
| `src/styles/` → `styles.css` | Designsystem & Layout | Token-basiertes CSS („Wochenblatt“ Hell- & „Nachtausgabe“ Dunkelmodus), responsive Layouts ab 320 px, 44×44 px Touch-Ziele und `prefers-reduced-motion`. |
| `src/app/` → `js/app.js` | Controller & State-Orchestrierung | Zentraler UI-Controller, View-Lifecycle, Dialog-Konfliktschutz, Multi-Tab-/Shared-Sync, Fokus-Timer, Ziele- & Bugwellen-Anbindung. |
| `src/validation.js` → `js/validation.js` | Datenprüfung | Zod-Mini-Schemas für Laden und Import. Offline-Modul erzeugt durch `scripts/build-validation.mjs`. |
| `js/icons.js` | Symbole | Lokale Material Symbols, Suchbegriffe und sichere SVG-Ausgabe für Aufgaben, Ideen und Ziele. |
| `js/state-model.js` | Datenmodell & Normalisierung | Validierung und Migration von `tasks`, `sessions`, `ideas` (inkl. Ziele mit `kind: "goal"`), Kategorien, Prioritäten und `passThrough`. |
| `js/sync-merge.js` | Revisions- & Merge-Engine | Feldweises `stampChanges()`, `mergeStates()`, Grabsteine (`tombstones`) und `applyInPlace()` für konfliktarme Multi-Tab- & Datei-Synchronisierung. |
| `js/shared-store.js` | Persistenz-Client | ETag/`If-Match`-Client für `serve.ps1` (`/api/state`, `/api/backups`) mit automatischer Tauri-IPC-Brücke (`window.__TAURI__`). |
| `js/goals.js` | Ziele-Fachlogik | Reines Modul für `Idee -> Ziel -> Aufgaben`: idempotente Umwandlung, deterministische Fortschrittsberechnung, Status- & Suchfilter. |
| `js/bow-wave.js` | Bugwellen-Simulator (Runde 4) | Deterministischer 21-Tage-Vorwärts-Überlauf-Fluss und Wellenbrecher-Vorschläge über `PlanningContext` (Zero-Schema, Tag-1-fähig). |
| `js/plan-impact.js` | Sehendes Umplanen (Runde 2) | Gemeinsamer 21-Tage-`PlanningContext`, Live-Bewertung von Terminkollisionen, Lücken, Kapazität und Frist-Dominoeffekten. |
| `js/rhythm-memory.js` | Wiederkehr-Gedächtnis (Runde 3) | Deterministisches Clustering erledigter Einzelaufgaben zur Erkennung wiederkehrender Muster und Jahres-Echos. |
| `js/deadline.js` | Fristen & Kipppunkt (Runde 1) | Rückwärtsplanung von Fristen gegen reale nutzbare Tageskapazität. |
| `js/free-time.js` | Lückenlotse | Berechnung freier Zeitfenster zwischen festen Terminen und passende Aufgabenempfehlungen. |
| `js/insights.js` | Wochen-Wetter & Kalibrierung | Lernt persönliche Zeitfaktoren und Tageskapazitäten aus realen Zeitbuchungen. |
| `js/leftover-triage.js` | Weichenstellung | Plant liegen gebliebene Aufgaben vergangener Tage unter Berücksichtigung von Fristen und Kapazität neu ein. |
| `js/calendar.js` | Kalender-Layout | Spalten- und Überlappungsberechnung für feste Uhrzeiten und Zeitblöcke. |
| `js/recurrence.js` | Wiederholungs-Engine | Expandiert Serienregeln (`daily`, `weekly`, `monthly`) samt Ausnahmen, Überschreibungen und Abschluss-Snapshots. |
| `js/ideas.js` | Ideen-Inbox | Erfassung, Suche, Sortierung, Partitionierung (ohne Ziele) und Aufgaben-Umwandlung. |
| `js/quick-entry.js` | Schnellzeile | Deterministischer Parser für natürliche Kurzeingaben (`Steuer bis fr 1h #finanzen !`). |
| `js/time-entries.js` | Zeiterfassung | Single Source of Truth für Zeitbuchungen (`sessions`), Validierung manueller Einträge und Summenabgleich. |
| `js/focus-policy.js` | Fokus-Regeln | Strenge Tagesbindung für den Fokusmodus (nur heutige offene Aufgaben fokussierbar). |
| `js/category-search.js` | Kategorie- & Volltextsuche | Zerlegt `#Kategorie`-Filter und Suchwörter mit Umlaut-Faltung. |
| `js/date-utils.js`, `js/day-clock.js`, `js/utils.js`, `js/boot-check.js` | Basis-Helfer | ISO-Datumsarithmetik, Mitternachtswechsel-Erkennung, HTML-Escaping, ID-Generator und Boot-Prüfung. |
| `windows/serve.ps1` | Lokaler Windows-HTTP-Server | Loopback-Server (`127.0.0.1:4173`) mit Datei-Whitelist, Sicherheitsheadern, `/api/state`, `/api/backups` und `/__shutdown`. |
| `windows/start.bat`, `windows/start-hidden.vbs`, `windows/beenden.bat`, `windows/autostart.ps1`, `windows/autostart-*.bat` | Windows-Launcher | Doppelklick-Start, unsichtbarer Autostart und sauberes Beenden im Browser-Modus. |
| `src-tauri/` | Tauri-v2-App (Desktop & Android) | Rust-Backend (`lib.rs`, `storage.rs`), `tauri.conf.json`, NSIS/WiX-Autostart-Hooks (`nsis/hooks.nsh`, `wix/autostart.wxs`) und Plattform-Icons. |
| `scripts/prepare-frontend.mjs`, `scripts/bump-version.mjs`, `scripts/generate-api-docs.mjs` | Build- & Doku-Skripte | Frontend-Bündelung für Tauri, Single-Source-of-Truth-Versionierung und automatische API-Referenz-Generierung. |
| `.github/workflows/quality.yml`, `.github/workflows/release.yml` | CI/CD & Weekly Release | Qualitätsprüfung (ESLint, Secretlint, PSScriptAnalyzer, pytest/Playwright, Cargo) und automatisches sonntägliches Multi-Plattform-Release. |
| `zensical.toml`, `requirements-docs.txt` | Dokumentationswebsite | Zensical-Konfiguration für lokale Generierung (`zensical serve`, `zensical build --strict --clean`). |
