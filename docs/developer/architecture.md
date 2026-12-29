# Architektur & Projektstruktur

`woche.` läuft lokal im Browser mit PowerShell-Server oder als Tauri-App. Beide Varianten verwenden dieselben HTML-, CSS- und JavaScript-Dateien.

---

## Technologie-Stack

| Bereich | Technik |
|---|---|
| Oberfläche | Semantisches HTML5 (`<dialog>`), CSS3 (Custom Properties, `color-mix`, Hell-/Dunkelmodus), inline SVG-Sprite |
| Anwendungslogik | Vanilla JavaScript (ES2022-Module unter `js/`), kein UI-Framework, esbuild nur für Zod Mini und die Schemas |
| Persistenz | `localStorage` (`woche.tracker.v1` gemeinsames Dokument, `woche.device.v1` gerätelokaler Laufzustand), lokale Datei `%LOCALAPPDATA%\woche\state.json`, JSON-Export/-Import |
| Synchronisierung | Feld- & instanzgenaue Zeitstempel (`meta`), Grabsteine (`tombstones`), konvergenter Merge (`js/sync-merge.js`), ETag/`If-Match` gegen `windows/serve.ps1` (`js/shared-store.js`) |
| Handyzugriff | Desktop-Tauri startet auf Wunsch `src-tauri/src/phone.rs` mit Axum, Tokio und einem lokal erzeugten QR-Code. [Ablauf und Grenzen](persistence-and-synchronization.md#handyzugriff) |
| Lokaler Server | `windows/serve.ps1` (Windows PowerShell 5.1+ / `.NET TcpListener`), Loopback-only (`127.0.0.1`), Asset-Whitelist, Sicherheitsheader, Zustands- & Backup-API |
| Qualitätssicherung | ESLint, Secretlint, PSScriptAnalyzer, pytest + Playwright (Edge/Chrome), axe-core |

---

## Gesamtarchitektur & Modulabhängigkeiten

```mermaid
flowchart LR
  subgraph Browser
    UI["index.html + styles.css"]
    APP["js/app.js<br/>Controller: Rendering, Dialoge,<br/>Timer, Persistenz, Events"]
    subgraph MOD["Reine Module ohne DOM"]
      SM["js/state-model.js<br/>Schema, Normalisierung, Seed"]
      TE["js/time-entries.js<br/>Buchungen, Tagesaufteilung"]
      IN["js/insights.js<br/>Zeitfaktor, Kapazität, Prognose"]
      LT["js/leftover-triage.js<br/>Weichenstellung"]
      QE["js/quick-entry.js<br/>Satz-Parser, Kategorievorschlag"]
      DC["js/day-clock.js<br/>Tageswechsel"]
      RC["js/recurrence.js / calendar.js<br/>Serien, feste Termine, Layout"]
      FT["js/free-time.js<br/>Lückenlotse & Tagesdrehbuch"]
      WP["js/week-plan.js<br/>Wochenfahrplan"]
      DL["js/deadline.js<br/>Kipppunkt"]
      PI["js/plan-impact.js<br/>Sehendes Umplanen"]
      FP["js/focus-policy.js<br/>Fokus nur heute"]
      ID["js/ideas.js<br/>Ideen-Inbox"]
      GL["js/goals.js<br/>Ziele & Hierarchie"]
      CS["js/category-search.js<br/>#Kategorie finden"]
      RM["js/rhythm-memory.js<br/>Wiederkehr-Gedächtnis"]
      SY["js/sync-merge.js<br/>Revisionen, Grabsteine, Merge"]
      DU["js/date-utils.js / utils.js"]
    end
    ST["js/shared-store.js<br/>GET/PUT /api/state"]
    LS[("localStorage<br/>Offline-Zwischenspeicher")]
  end
  SRV["windows/serve.ps1<br/>127.0.0.1:4173"]
  FILE[("state.json + backups/")]

  SRV -- "statische Dateien aus js/" --> UI
  UI --> APP
  APP --> SM & TE & IN & LT & QE & DC & RC & FT & WP & DL & PI & FP & ID & GL & CS & SY & RM
  RM --> QE & RC
  LT --> IN
  DL --> FT & IN
  WP --> FT & PI
  PI --> FT & IN & DL & RC & LT
  ID --> QE & CS
  QE --> CS
  APP <-->|"storage-Ereignis, Merge"| LS
  APP --> ST
  ST <-->|"ETag / If-Match, 412 → Merge"| SRV
  SRV <--> FILE
  APP -- "POST /__shutdown" --> SRV
```

---

## Architekturprinzipien

1. **Ein Zustand, alles abgeleitet:** `state` (`tasks`, `sessions`, `ideas`, `tombstones`) ist die einzige persistierte Fachwahrheit. Nach Mutationen wird `saveState()` und `renderAll()` aufgerufen. Kennzahlen, Zeitfaktor, Tageskapazität, Wochen-Wetter, Lücken, Kipppunkte, Weichenstellung und Auswirkungs-Diffs werden nie gespeichert, sondern deterministisch abgeleitet. **Das Rendern selbst speichert nie.**
2. **Nur die sichtbare Ansicht wird gezeichnet:** `renderAll()` baut Indizes und Planungskontext einmal und zeichnet über `renderViewContent()` nur `ui.view`. `applyView()` zeichnet eine Ansicht beim Einblenden nach, wenn ihre Render-Generation (`ui.drawnGeneration[view]`) älter ist als `ui.renderGeneration`. Tests und Debugging erzwingen alle Ansichten mit `renderAll({ allViews: true })`.
3. **Gemeinsamer Planungskontext pro Render:** `renderAll()` baut über `buildPlanningContext()` (`js/plan-impact.js`) einmalig Kalibrierung, Tageskapazität, 21-Tage-Lücken, nutzbare Fristminuten und Basis-Kipppunkte auf und teilt diesen Kontext mit Prognose, Lückenlotse, Weichenstellung, Kipppunkten und Sehendem Umplanen.
4. **Buchungen sind die Wahrheit:** `state.sessions` tragen das tatsächliche Arbeitsdatum (`date`). `task.spent` wird ausschließlich über `syncTrackedTime()` daraus abgeleitet.
5. **Reine Fachmodule ohne DOM:** Sämtliche Fachlogik lebt in testbaren, DOM-freien Modulen unter `js/`. `js/app.js` fungiert als Controller und exportiert die reinen Funktionen am Ende über `Object.assign(window, …)` für direkte Browser-Unit-Tests via `page.evaluate`.
6. **Lokale Kalenderzeit (DST-fest):** Tage sind ISO-Strings (`YYYY-MM-DD`). Datumsarithmetik rechnet über die lokale Mittagszeit (`atNoon`) bzw. ganze Kalendertage (`recurrence.js`), Uhrzeiten fester Termine sind lokale Wanduhrzeiten (`HH:MM`).
7. **Tageswechsel ohne Dauer-Polling:** `js/day-clock.js` stellt einen Timeout auf die nächste lokale Mitternacht (gedeckelt auf 1 Stunde gegen Ruhezustand/eingefrorene Tabs) plus Sofortprüfung bei `visibilitychange`, `focus` und `pageshow`. Der 1-Sekunden-Takt läuft nur bei aktivem Fokus-Timer.
8. **Nichts wird blind überschrieben:** Jede Änderung wird automatisch feldgenau gestempelt (`stampChanges`) und vor dem Schreiben zusammengeführt (`mergeStates`).

---

## Vom Quelltext zur App

`npm run build` verkettet die nummerierten Teile aus `src/app/` und `src/styles/` zu `js/app.js` und `styles.css` und aktualisiert `src/INDEX.md`. `scripts/build-validation.mjs` bündelt nur `src/validation.js` mit Zod Mini als `js/validation.js`. Diese Ausgaben nicht von Hand bearbeiten. `npm run build:check` prüft sie ohne Schreibzugriff.

Der Controller prüft Importe vor der Vorschau. `js/state-model.js` verwendet dieselben Basisschemas beim Laden und führt die fachliche Normalisierung aus. Nur `js/icons.js` kennt die lokalen Symbolpfade. Die gespeicherten Schlüssel bleiben unabhängig vom Katalog. Siehe [Datenmodell](data-model.md) und [Verträge](vertraege.md).

## Projektstruktur

```text
index.html                         Oberfläche, Dialoge und SVG-Icon-Sprite
styles.css                         Designsystem („Wochenblatt“ / „Nachtausgabe“), Layout, Responsive
js/                                Native ES-Module
  validation.js                    Generierte Zod-Schemas für Laden und Import
  icons.js                         Lokale SVG-Pfade, Suchbegriffe und sichere Ausgabe
  app.js                           Controller: Rendering, Dialoge, Timer, Persistenz, Sync, Events
  state-model.js                   15 Kategorien, Schema, normalizeState, passThrough, Seed
  sync-merge.js                    Revisionen (meta), Grabsteine (tombstones), feldbasierter Merge
  shared-store.js                  HTTP-Client für /api/state und /api/backups (ETag / If-Match)
  plan-impact.js                   Sehendes Umplanen: Planungskontext, Kollision, Lücken, Frist-Domino, Alternativtag
  deadline.js                      Fristen mit Kipppunkt: nutzbare Minuten/Tag, Rückwärtsplanung (21 Tage)
  free-time.js                     Lückenlotse: freie Lücken zwischen festen Blöcken, Vorschläge, Tagesbilanz
  leftover-triage.js               Weichenstellung: Liegengebliebenes (13 Tage), Tageslast, Vorschläge, Wanderer
  insights.js                      Wochen-Wetter: Zeitfaktor, Tageskapazität (P75), 400× deterministisches Monte-Carlo
  calendar.js                      Zeitliche Bindung (fest vs. flexibel), Kalender-Spaltenlayout, Monatsraster
  recurrence.js                    Wiederholungsregeln, Expandieren pro Zeitraum, Beschreibungen
  focus-policy.js                  Zentrale Fokus-Regel (nur offene Aufgaben von heute)
  ideas.js                         Ideen-Inbox: Parser, Suche, Partitionierung, Umwandlung in Aufgabe
  quick-entry.js                   Schnellzeile: Satz-Parser und lernender Wortstamm-Kategorievorschlag
  category-search.js               #Kategorie-Suche über Bezeichnung und Schlüssel (Umlaut-normalisiert)
  rhythm-memory.js                 Wiederkehr-Gedächtnis: unbemerkte Rhythmen & Jahres-Echo aus erledigten Aufgaben
  time-entries.js                  Zeitbuchungen: Mitternachts-Split, Validierung, Summenbildung
  day-clock.js                     Automatischer Tageswechsel über Mitternacht
  date-utils.js                    Kalender-, ISO-Wochen- und Formatierungsfunktionen
  utils.js                         escapeHtml, clamp, uid
windows/serve.ps1                  Lokaler HTTP-Server: Whitelist, Sicherheitsheader, Zustands- & Backup-API
windows/start.bat / start-hidden.vbs  Sichtbarer bzw. unsichtbarer Starter für Windows
windows/autostart.ps1 / autostart-*.bat  Autostart-Verwaltung unter Windows
windows/beenden.bat / beenden.ps1  Sauberes Beenden des lokalen Servers
docs/
  user/                            Benutzerdokumentation + assets/screenshots/
  developer/                       Entwicklerdokumentation
  feature-ideas.md                 Kompakter Feature-Katalog für Agenten
  features/                        Ausführliche User-Feature-Seiten mit Screenshots
tests/                             pytest + Playwright-Suite (28 Testdateien), ESLint-Config, Audit, Screenshot-Skript
.github/                           CI-Workflow (quality.yml) und Dependabot
```

---

**Weiterlesen:** [Datenmodell & Migrationen](data-model.md)
