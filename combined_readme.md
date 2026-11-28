=== docs/developer/api-reference.md ===
# Lokale Server-API (`serve.ps1`)

`serve.ps1` ist ein minimaler, single-threaded HTTP/1.1-Server in Windows PowerShell 5.1+ (`.NET TcpListener`), der ausschließlich an `127.0.0.1` (Standardport `4173`, Ausweichbereich `4173..4192`) bindet.

---

## Endpunkte

| Methode & Pfad | Zweck & Verhalten |
|---|---|
| `GET /`, `GET /<asset>`, `HEAD …` | Liefert ausschließlich freigegebene Dateien aus der statischen Whitelist (`index.html`, `styles.css`, `favicon.svg`, `woche.ico`, `js/<modul>.js`). Alles andere liefert `404`. |
| `GET /__health` | Lebenszeichen (`200`, `{"app":"woche",…}`), damit ein zweiter Start über `start.bat` den laufenden Server erkennt. |
| `POST /__shutdown` | Beendet den lokalen Server sauber. Erfordert `Origin: http://127.0.0.1:<Port>`, `X-Woche-Shutdown: 1` und `Sec-Fetch-Site: same-origin` (sonst `403`). |
| `GET /api/state` | Liefert die gemeinsame Datei `%LOCALAPPDATA%\woche\state.json` samt starkem SHA-256-`ETag`. Unterstützt `If-None-Match` → `304 Not Modified`. Existiert keine Datei, antwortet der Server mit `200`, Body `null` und `ETag: "empty"`. |
| `PUT /api/state` | Schreibt `state.json` atomisch (`state.json.tmp` → `File.Replace`) und legt zuvor max. alle 10 Minuten ein Backup an. Liefert `200` mit neuem `ETag` oder `412 Precondition Failed` samt aktuellem Stand und aktuellem `ETag`. |
| `GET /api/backups` | Listet vorhandene Sicherungen unter `%LOCALAPPDATA%\woche\backups\` (Name, Zeitpunkt, Größe). |
| `GET /api/backups/<name>` | Liefert den JSON-Inhalt einer einzelnen Sicherungsdatei (strikte Dateinamen-Prüfung gegen Path Traversal). |

Ist `WOCHE_SHARED_STATE=off` gesetzt, liefern alle `/api/*`-Routen `404`.

---

## Validierung & Fehlercodes von `/api/state`

| Statuscode | Ursache |
|---|---|
| `200 OK` | Gelesen oder atomisch gespeichert (inkl. `ETag`) |
| `304 Not Modified` | `If-None-Match` entspricht dem aktuellen `ETag` |
| `400 Bad Request` | Kein gültiges JSON oder ungültiges `woche.`-Dokument (`tasks` fehlt / kein Array, `sessions`/`ideas` ungültig, `version !== 1`) |
| `403 Forbidden` | Fehlender oder ungültiger `X-Woche-Client`-Header, fremder `Origin` oder fremdes `Sec-Fetch-Site` |
| `404 Not Found` | Nicht auf Whitelist, Datei nicht vorhanden oder `WOCHE_SHARED_STATE=off` |
| `405 Method Not Allowed` | Nicht erlaubte HTTP-Methode |
| `411 Length Required` | `Content-Length` fehlt bei `PUT` |
| `412 Precondition Failed` | `If-Match` veraltet; Antwort-Body enthält den aktuellen Stand der Datei + aktuellen `ETag` |
| `413 Payload Too Large` | Request-Body größer als **10 MB** (`$maxBodyBytes`) |
| `415 Unsupported Media Type` | `Content-Type` ist nicht `application/json` |
| `421 Misdirected Request` | Fremder `Host`-Header (z. B. `localhost` oder externe Domain → Schutz gegen DNS-Rebinding) |
| `428 Precondition Required` | `If-Match`-Header fehlt bei `PUT /api/state` |

---

## Sicherheitsmodell

- **Loopback-only & Host-Prüfung:** Bindet ausschließlich an `127.0.0.1` und prüft den `Host`-Header exakt gegen `127.0.0.1:<selectedPort>` (sonst `421`).
- **CSRF- & Cross-Origin-Schutz:** Alle `/api`-Aufrufe verlangen `X-Woche-Client: 1` (fremde Webseiten müssten dafür einen CORS-Preflight senden, den der Server immer ablehnt) sowie passenden `Origin` (bei `PUT` Pflicht) und `Sec-Fetch-Site: same-origin`.
- **Sicherheitsheader auf Antworten:** `Content-Security-Policy` (`default-src 'self'`, `script-src 'self'`, `connect-src 'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`.
- **Datei-Whitelist & Path-Traversal-Schutz:** Statische Auslieferung erlaubt nur explizit gelistete Dateien (`$allowedModules` in `serve.ps1`, Zeile 462) und prüft den kanonischen Pfad gegen `$rootPrefix`.
- **Lazy-Loading des JSON-Serializers:** `System.Web.Extensions` (`JavaScriptSerializer`) wird erst beim ersten `/api`-Aufruf geladen, damit der Serverstart auf kalten CI-Runnern schnell bleibt.
- **Schutzgrenze:** Das Modell schützt vor fremden Webseiten im Browser, nicht vor anderen Programmen unter demselben Windows-Benutzerkonto (diese könnten `%LOCALAPPDATA%\woche\state.json` ohnehin direkt im Dateisystem lesen).

---

**Weiterlesen:** [Testing & CI/CD](testing-and-ci.md)



=== docs/developer/architecture.md ===
# Architektur & Projektstruktur

`woche.` ist eine Local-First-Webanwendung in reinem HTML, CSS und nativen ES-Modulen (Vanilla JavaScript) mit einem minimalen lokalen HTTP-Server in PowerShell (`serve.ps1`).

---

## Technologie-Stack

| Bereich | Technik |
|---|---|
| Oberfläche | Semantisches HTML5 (`<dialog>`), CSS3 (Custom Properties, `color-mix`, Hell-/Dunkelmodus), inline SVG-Sprite |
| Anwendungslogik | Vanilla JavaScript (ES2022-Module unter `js/`), kein Framework, kein Bundler |
| Persistenz | `localStorage` (`woche.tracker.v1` gemeinsames Dokument, `woche.device.v1` gerätelokaler Laufzustand), lokale Datei `%LOCALAPPDATA%\woche\state.json`, JSON-Export/-Import |
| Synchronisierung | Feld- & instanzgenaue Zeitstempel (`meta`), Grabsteine (`tombstones`), konvergenter Merge (`js/sync-merge.js`), ETag/`If-Match` gegen `serve.ps1` (`js/shared-store.js`) |
| Lokaler Server | `serve.ps1` (Windows PowerShell 5.1+ / `.NET TcpListener`), Loopback-only (`127.0.0.1`), Asset-Whitelist, Sicherheitsheader, Zustands- & Backup-API |
| Qualitätssicherung | ESLint, Secretlint, PSScriptAnalyzer, pytest + Playwright (Edge/Chrome), axe-core |

---

## Gesamtarchitektur & Modulabhängigkeiten

```mermaid
flowchart LR
  subgraph Browser
    UI["index.html + styles.css"]
    APP["js/app.js<br/>Controller: Rendering, Dialoge,<br/>Timer, Persistenz, Events"]
    subgraph Reine Module ohne DOM
      SM["js/state-model.js<br/>Schema, Normalisierung, Seed"]
      TE["js/time-entries.js<br/>Buchungen, Tagesaufteilung"]
      IN["js/insights.js<br/>Zeitfaktor, Kapazität, Prognose"]
      LT["js/leftover-triage.js<br/>Weichenstellung"]
      QE["js/quick-entry.js<br/>Satz-Parser, Kategorievorschlag"]
      DC["js/day-clock.js<br/>Tageswechsel"]
      RC["js/recurrence.js / calendar.js<br/>Serien, feste Termine, Layout"]
      FT["js/free-time.js<br/>Lückenlotse"]
      DL["js/deadline.js<br/>Kipppunkt"]
      PI["js/plan-impact.js<br/>Sehendes Umplanen"]
      FP["js/focus-policy.js<br/>Fokus nur heute"]
      ID["js/ideas.js<br/>Ideen-Inbox"]
      CS["js/category-search.js<br/>#Kategorie finden"]
      SY["js/sync-merge.js<br/>Revisionen, Grabsteine, Merge"]
      DU["js/date-utils.js / utils.js"]
    end
    ST["js/shared-store.js<br/>GET/PUT /api/state"]
    LS[("localStorage<br/>Offline-Zwischenspeicher")]
  end
  SRV["serve.ps1<br/>127.0.0.1:4173"]
  FILE[("%LOCALAPPDATA%\woche\state.json<br/>+ backups/")]

  SRV -- statische Dateien aus js/ --> UI
  UI --> APP
  APP --> SM & TE & IN & LT & QE & DC & RC & FT & DL & PI & FP & ID & CS & SY
  LT --> IN
  DL --> FT & IN
  PI --> FT & IN & DL & RC & LT
  ID --> QE & CS
  QE --> CS
  APP <-- "storage-Ereignis, Merge" --> LS
  APP --> ST
  ST <-- "ETag / If-Match, 412 → Merge" --> SRV
  SRV <--> FILE
  APP -- "POST /__shutdown" --> SRV
```

---

## Architekturprinzipien

1. **Ein Zustand, alles abgeleitet:** `state` (`tasks`, `sessions`, `ideas`, `tombstones`) ist die einzige persistierte Fachwahrheit. Nach Mutationen wird `saveState()` und `renderAll()` aufgerufen. Kennzahlen, Zeitfaktor, Tageskapazität, Wochen-Wetter, Lücken, Kipppunkte, Weichenstellung und Auswirkungs-Diffs werden nie gespeichert, sondern deterministisch abgeleitet. **Das Rendern selbst speichert nie.**
2. **Gemeinsamer Planungskontext pro Render:** `renderAll()` baut über `buildPlanningContext()` (`js/plan-impact.js`) einmalig Kalibrierung, Tageskapazität, 21-Tage-Lücken, nutzbare Fristminuten und Basis-Kipppunkte auf und teilt diesen Kontext mit Prognose, Lückenlotse, Weichenstellung, Kipppunkten und Sehendem Umplanen.
3. **Buchungen sind die Wahrheit:** `state.sessions` tragen das tatsächliche Arbeitsdatum (`date`). `task.spent` wird ausschließlich über `syncTrackedTime()` daraus abgeleitet.
4. **Reine Fachmodule ohne DOM:** Sämtliche Fachlogik lebt in testbaren, DOM-freien Modulen unter `js/`. `js/app.js` fungiert als Controller und exportiert die reinen Funktionen am Ende über `Object.assign(window, …)` für direkte Browser-Unit-Tests via `page.evaluate`.
5. **Lokale Kalenderzeit (DST-fest):** Tage sind ISO-Strings (`YYYY-MM-DD`). Datumsarithmetik rechnet über die lokale Mittagszeit (`atNoon`) bzw. ganze Kalendertage (`recurrence.js`), Uhrzeiten fester Termine sind lokale Wanduhrzeiten (`HH:MM`).
6. **Tageswechsel ohne Dauer-Polling:** `js/day-clock.js` stellt einen Timeout auf die nächste lokale Mitternacht (gedeckelt auf 1 Stunde gegen Ruhezustand/eingefrorene Tabs) plus Sofortprüfung bei `visibilitychange`, `focus` und `pageshow`. Der 1-Sekunden-Takt läuft nur bei aktivem Fokus-Timer.
7. **Nichts wird blind überschrieben:** Jede Änderung wird automatisch feldgenau gestempelt (`stampChanges`) und vor dem Schreiben zusammengeführt (`mergeStates`).

---

## Projektstruktur

```text
index.html                         Oberfläche, Dialoge und SVG-Icon-Sprite
styles.css                         Designsystem („Wochenblatt“ / „Nachtausgabe“), Layout, Responsive
js/                                Anwendungscode (19 native ES-Module, ohne Build)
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
  time-entries.js                  Zeitbuchungen: Mitternachts-Split, Validierung, Summenbildung
  day-clock.js                     Automatischer Tageswechsel über Mitternacht
  date-utils.js                    Kalender-, ISO-Wochen- und Formatierungsfunktionen
  utils.js                         escapeHtml, clamp, uid
serve.ps1                          Lokaler HTTP-Server: Whitelist, Sicherheitsheader, Zustands- & Backup-API
start.bat / start-hidden.vbs       Sichtbarer bzw. unsichtbarer Starter für Windows
autostart.ps1 / autostart-*.bat    Autostart-Verwaltung unter Windows
beenden.bat / beenden.ps1          Sauberes Beenden des lokalen Servers
docs/
  user/                            Benutzerdokumentation + assets/screenshots/
  developer/                       Entwicklerdokumentation
  feature-ideas.md                 Multi-Agent-Produktideen-Backlog
  synchronization-analysis.md      Historische Sync-Analyse (Stufen 0–3)
  lueckenlotse-team-entscheidung.md Architekturentscheidung Lückenlotse
tests/                             pytest + Playwright-Suite (28 Testdateien), ESLint-Config, Audit, Screenshot-Skript
.github/                           CI-Workflow (quality.yml) und Dependabot
```

---

**Weiterlesen:** [Datenmodell & Migrationen](data-model.md)



=== docs/developer/data-model.md ===
# Datenmodell & Migrationen

Das gesamte Fachmodell wird in `js/state-model.js` normalisiert und validiert. Die Schema-Version ist stabil bei `version: 1` (erzwungen von `serve.ps1` und `js/sync-merge.js`).

---

## Gemeinsames Dokument (`woche.tracker.v1` / `state.json`)

```jsonc
{
  "version": 1,
  "tasks": [{
    "id": "task-…",
    "title": "…",                // max. 120 Zeichen
    "notes": "",                 // max. 500 Zeichen
    "day": "2026-11-18",         // ISO-Datum (lokaler Kalender)
    "category": "arbeit",        // Schlüssel aus CATEGORIES
    "priority": "normal",        // "high" | "normal" | "low"
    "estimate": 45,              // Minuten (1..600)
    "spent": 0,                  // abgeleitet aus sessions via syncTrackedTime()
    "done": false,
    "completedAt": null,         // Epoch-ms oder null
    "createdAt": 1763452800000,  // Epoch-ms
    "deferrals": 0,              // Anzahl Weiterverschiebungen von vergangenen Tagen (0..999)
    "time": null,                // "HH:MM" (fester Termin) oder null (flexibel)
    "deadline": null,            // optional: "YYYY-MM-DD", nur Einzelaufgaben (repeat === null)
    "repeat": null,              // oder { frequency, interval, weekdays, monthDay, until, windowStart, windowEnd, occurrences }
    "meta": {
      "rev": 3,
      "updatedAt": 1763452800000,
      "fields": { "title": 1763452800000, "day": 1763400000000 },
      "occ": { "2026-11-18": 1763452800000 },   // nur Serien: Zeitstempel je Termin
      "restoredAt": 1763452900000               // nur nach ausdrücklichem Wiederherstellen
    }
  }],
  "sessions": [{
    "id": "session-…",
    "taskId": "task-…",          // oder "<seriesId>~YYYY-MM-DD" bei Serienterminen
    "date": "2026-11-18",        // tatsächlicher Arbeitstag (ISO)
    "seconds": 1800,             // > 0
    "endedAt": "2026-11-18T11:00:00.000Z",
    "source": "timer",           // "timer" | "manual"
    "note": "",                  // max. 200 Zeichen
    "createdAt": 1763452800000,
    "meta": { "rev": 1, "updatedAt": 1763452800000, "fields": { /* … */ } }
  }],
  "ideas": [{
    "id": "idea-…",
    "title": "…",                // max. 120 Zeichen
    "notes": "",                 // max. 500 Zeichen
    "category": null,            // Schlüssel aus CATEGORIES oder null
    "archived": false,
    "convertedTo": null,         // oder { "taskId": "task-…", "day": "2026-11-20" }
    "createdAt": 1763452800000,
    "updatedAt": 1763452800000,
    "meta": { "rev": 1, "updatedAt": 1763452800000, "fields": { /* … */ } }
  }],
  "isDemo": false,
  "tombstones": {
    "tasks": { "task-…": 1763452800000 },
    "sessions": {},
    "ideas": {}
  }
}
```

### Gerätelokaler Laufzustand (`woche.device.v1`)

Laufender Timer und gewählter Fokus liegen getrennt vom gemeinsamen Dokument, damit ein Browser keinen fremden Timer stoppt:

```json
{
  "activeTimer": { "taskId": "task-…", "startedAt": 1763452800000 },
  "focusTaskId": "task-…"
}
```

Weitere rein browserlokale UI-Einstellungen liegen unter eigenen Schlüsseln: `woche.view.v1`, `woche.calendar.mode.v1`, `woche.dayframe.v1`, `woche.theme.v1`, `woche.triage.collapsed.v1`, `woche.backup.exportedAt.v1`, `woche.backup.reminderAt.v1`.

---

## Wiederkehrende Aufgaben (`repeat`)

Wiederholungen sind als Regel direkt an der Aufgabe gespeichert (`js/recurrence.js`). Einzelne Termine werden pro Zeitraum dynamisch abgeleitet und tragen die stabile ID **`<seriesId>~YYYY-MM-DD`** (wobei das Datum der ursprüngliche `ruleKey` ist).

In `repeat.occurrences[ruleKey]` wird ein Eintrag **nur** persistiert, wenn etwas mit diesem Termin geschehen ist:
- `done` / `completedAt` / `spent`
- `skipped: true` (ausgelassener Termin)
- `day: "YYYY-MM-DD"` (verschobener Einzeltermin)
- Überschriebene Einzelfelder (`OVERRIDE_FIELDS`: `title`, `notes`, `estimate`, `priority`, `category`, `time`)
- `snapshot`: speichert beim Abhaken die damaligen Werte, sodass spätere Änderungen an der Serienregel die historische Kalibrierung nicht umschreiben.

---

## Kategorien (`CATEGORIES` in `js/state-model.js`)

Der Schlüssel wird gespeichert und darf nie geändert werden; Bezeichnung, Farben und Icon (`#i-cat-<schlüssel>` in `index.html`) sind reine Anzeige.

| Schlüssel | Bezeichnung | Farbe | Schrift (`ink`) | | Schlüssel | Bezeichnung | Farbe | Schrift (`ink`) |
|---|---|---|---|---|---|---|---|---|
| `arbeit` | Arbeit | `#e86c4b` | `#a94930` | | `gesundheit` | Gesundheit | `#4d9f76` | `#357554` |
| `familie` | Familie & Kinder | `#d75f88` | `#a63c63` | | `glaube` | Glaube & Gebet | `#5866b8` | `#3c478f` |
| `privat` | Privat | `#6d8fe4` | `#4968b3` | | `reisen` | Reisen & Ausflüge | `#1f9eb3` | `#14707f` |
| `soziales` | Soziales | `#4f9fc7` | `#2d7492` | | `erholung` | Erholung | `#d1935d` | `#a36532` |
| `haushalt` | Haushalt | `#4c9b87` | `#256b5b` | | `lernen` | Lernen | `#9575d3` | `#6d4dab` |
| `finanzen` | Finanzen | `#7d8f5a` | `#5d6c3c` | | `kreativ` | Kreativ | `#b263ad` | `#803f7c` |
| `verwaltung` | Behörden & Papiere | `#6f8296` | `#4a5a6b` | | `sonstiges` | Sonstiges | `#969187` | `#6b675e` |
| `orga` | Orga | `#bd9551` | `#896428` | | | | | |

---

## Normalisierung, Vorwärtskompatibilität & Migrationen

- **Ein Validator für alles:** `normalizeState(raw)` läuft beim Laden aus `localStorage`, beim Abruf aus `/api/state` und beim JSON-Import. Ungültige Aufgaben oder Sessions ohne zugehörige Aufgabe werden sicher verworfen; fehlende Felder erhalten definierte Standardwerte.
- **Vorwärtskompatibilität (`passThrough`):** Unbekannte Felder an Aufgaben, Buchungen, Ideen und auf oberster Ebene werden von `passThrough()` (`js/sync-merge.js`) unverändert durchgereicht, damit ein älterer Tab keine Felder einer neueren Version löscht.
- **Legacy-Migration `task.spent` → `sessions`:** Enthält ein alter Export `task.spent > 0` ohne deckende Buchungen, erzeugt `normalizeState()` automatisch eine manuelle Ausgleichsbuchung (`LEGACY_ENTRY_NOTE`) und gleicht `spent` danach über `syncTrackedTime()` ab.
- **Migration ohne `meta`:** Datensätze älterer Exporte ohne `meta`-Block erhalten beim Merge implizit den Zeitstempel `0` (*„älter als jede echte Änderung“*), sodass beim Umstieg keine Scheinkonflikte entstehen.
- **Abwärtskompatibilität:** `ideas`, `deadline`, `meta` und `tombstones` sind abwärtskompatibel beim Einlesen älterer Exporte (sie starten leer bzw. mit `null`/`0`). Ein sehr alter Build vor Einführung von `passThrough` verwirft neuere Felder beim Speichern.

---

**Weiterlesen:** [Persistenz & Synchronisierung](persistence-and-synchronization.md)



=== docs/developer/desktop-mobile-release.md ===
# Desktop-, Android- & Weekly-Release-Setup (Tauri v2)

`woche.` nutzt **Tauri v2**, um das unveränderte Vanilla-Frontend (`index.html`, `styles.css`, `js/`) als native App für **Windows, macOS, Linux und Android** auszuliefern — ohne Frontend-Bundler und mit **100 % kompatibler lokaler Datenhaltung**.

---

## 1. Wie es technisch funktioniert

- **Frontend-Bündelung & zentrale Version (Single Source of Truth):** Die App-Version wird ausschließlich in `package.json` gepflegt. `src-tauri/tauri.conf.json` verweist direkt auf `"../package.json"`, und `npm run prepare:frontend` (`scripts/prepare-frontend.mjs`) synchronisiert die Version vor jedem Build automatisch in `src-tauri/Cargo.toml` und kopiert anschließend `index.html`, `styles.css`, `favicon.svg`, `woche.ico` und `js/` nach `dist/`.
- **Eigenes Installer-Branding, Autostart & Mehrsprachigkeit:** Der Windows-NSIS-Installer (`.exe`) nutzt das `woche.`-Logo (`icon.ico`), eigene Seitenleisten- und Kopfzeilengrafiken (`nsis-sidebar.bmp`, `nsis-header.bmp`), einen Sprachauswahl-Dialog für **Deutsch, Englisch und Französisch** sowie einen NSIS-Hook (`src-tauri/nsis/hooks.nsh`), der `woche.` bei der Installation direkt in den Windows-Autostart (`HKCU\Software\Microsoft\Windows\CurrentVersion\Run`) einträgt und bei der Deinstallation wieder entfernt. Für `.msi` (WiX) werden analog `de-DE`, `en-US` und `fr-FR` mit gebrandeten Grafiken (`wix-dialog.bmp`, `wix-banner.bmp`) und Autostart-Fragment (`src-tauri/wix/autostart.wxs`) erzeugt.
- **Datenspeicherung (Rust-Backend):** `src-tauri/src/storage.rs` implementiert denselben atomaren Dateispeicher wie `serve.ps1` (inkl. SHA-256-ETags, Konflikterkennung und 30 rotierenden Backups):
  - **Windows:** `%LOCALAPPDATA%\woche\state.json` *(identisch mit dem bisherigen Browser-/PowerShell-Betrieb — vorhandene Daten bleiben sofort erhalten)*
  - **macOS:** `~/Library/Application Support/woche/state.json`
  - **Linux:** `~/.local/share/woche/state.json`
  - **Android:** App-privates Datenverzeichnis (`app_data_dir()/state.json`)
- **Nahtlose Brücke:** `js/shared-store.js` erkennt automatisch `window.__TAURI__.core.invoke` und nutzt in der Tauri-App die nativen Rust-Commands (`state_pull`, `state_push`, `list_backups`, `read_backup`). Im Browser bleibt der bisherige HTTP-Betrieb über `serve.ps1` unverändert aktiv.
- **Auto-Updater (Desktop):** Beim Start prüft `js/app.js` nach 4 Sekunden leise auf neue GitHub Releases (`latest.json`) und zeigt bei Bedarf einen unaufdringlichen Toast mit **„Aktualisieren“**-Button.

---

## 2. Lokale Entwicklung & Builds

### Voraussetzungen
- **Node.js 22+** & **Rust (stable)**
- **Windows:** Edge WebView2 (unter Windows 10/11 bereits vorhanden) + Visual Studio C++ Build Tools
- **macOS:** Xcode Command Line Tools (`xcode-select --install`)
- **Linux:** `libwebkit2gtk-4.1-dev`, `libappindicator3-dev`, `librsvg2-dev`, `patchelf`
- **Android (optional lokal):** Android Studio / Android SDK + NDK + Java 17

### Befehle
```bash
npm install

# Desktop-App im Entwicklungsmodus starten
npm run desktop:dev

# Produktions-Installer für das aktuelle OS bauen (.exe/.msi, .dmg oder .AppImage/.deb)
npm run desktop:build

# Rust-Storage-Tests ausführen
cargo test --manifest-path src-tauri/Cargo.toml

# Android-Projekt initialisieren und APK bauen
npm run android:init
npm run android:build
```

---

## 3. Wöchentliches automatisches Release (GitHub Actions)

Der Workflow `.github/workflows/release.yml` läuft automatisch **jeden Sonntag um 19:00 UTC (20:00 MEZ / 21:00 MESZ)** auf dem Branch `main` (und kann jederzeit manuell unter **Actions → Weekly Release → Run workflow** gestartet werden).

Ablauf:
1. Prüft, ob es auf `main` neue Commits seit dem letzten `v*`-Tag gibt (überspringt sonst ohne leeres Release).
2. Erhöht die Version automatisch in `package.json` (Single Source of Truth) und synchronisiert `src-tauri/Cargo.toml` (`scripts/bump-version.mjs`), erstellt Commit + Tag `vX.Y.Z`.
3. Baut parallel:
   - **Windows:** `.exe` (NSIS-Installer mit Sprachauswahl DE/EN/FR, ohne Admin-Rechte, mit `woche.`-Branding) & `.msi` (`de-DE`, `en-US`, `fr-FR`)
   - **macOS:** Universal `.dmg` (Apple Silicon & Intel)
   - **Linux:** `.AppImage` & `.deb`
   - **Android:** direkt installierbare `woche-vX.Y.Z-android-arm64.apk`
4. Veröffentlicht das GitHub Release inkl. automatisch generierter Release Notes.

---

## 4. Einmalige GitHub-Einrichtung (empfohlen)

Das wöchentliche Release funktioniert auch **ohne** zusätzliche Secrets sofort. Für **Auto-Updates auf Desktop** und **nahtlose Android-Updates** empfiehlt sich folgende einmalige 2-Minuten-Einrichtung unter **GitHub → Repository Settings → Secrets and variables → Actions**:

### A) Auto-Updater aktivieren (kostenlos)
1. Lokal einmalig ein Tauri-Schlüsselpaar erzeugen:
   ```bash
   npx tauri signer generate -w ~/.tauri/woche.key
   ```
2. Den Inhalt von `~/.tauri/woche.key` als **Repository Secret** anlegen:
   - `TAURI_SIGNING_PRIVATE_KEY` = Inhalt der `.key`-Datei
   - `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` = dein gewähltes Passwort (oder leer lassen)
3. Den Inhalt von `~/.tauri/woche.key.pub` als **Repository Variable** (*Variables*, nicht Secrets!) anlegen:
   - `TAURI_SIGNING_PUBLIC_KEY` = Inhalt der `.key.pub`-Datei

Sobald beide gesetzt sind, signiert `release.yml` automatisch alle Desktop-Bundles und veröffentlicht `latest.json` für den eingebauten Auto-Updater.

### B) Fester Android-Keystore (optional, für Updates ohne Neuinstallation)
Ohne festen Keystore signiert CI die APK mit einem temporären Schlüssel (dann muss man vor einem Android-Update die Vorversion kurz deinstallieren). Mit einem festen Keystore lassen sich neue APKs direkt drüberinstallieren:
```bash
keytool -genkeypair -v -keystore woche-android.keystore -alias woche \
  -keyalg RSA -keysize 2048 -validity 10000
```
Danach die Datei als Base64 kodieren und als GitHub Secrets hinterlegen:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS` (`woche`)
- `ANDROID_KEY_PASSWORD`

---

## 5. Installation im kleinen Kreis (Hinweise für Tester)

Da für kleine Kreise kein kostenpflichtiges Code-Signing-Zertifikat nötig ist:
- **Windows:** Bei der blauen SmartScreen-Meldung auf *„Weitere Informationen“ → „Trotzdem ausführen“* klicken. Die App installiert sich danach ohne Admin-Rechte in `%LOCALAPPDATA%` (wie Google Chrome).
- **macOS:** `.dmg` öffnen, `woche.` in *Programme* ziehen. Beim ersten Start Rechtsklick → *Öffnen* (oder in *Systemeinstellungen → Datenschutz & Sicherheit → Dennoch öffnen*).
- **Linux:** `.deb` per Doppelklick/Software-Center installieren oder `.AppImage` ausführbar machen (`chmod +x`).
- **Android:** `.apk` vom GitHub Release herunterladen, antippen und einmalig *„Aus dieser Quelle zulassen“* bestätigen.



=== docs/developer/development-setup.md ===
# Entwicklungsumgebung einrichten

`woche.` hat **keinen Build-Schritt**, **kein TypeScript**, **keine Datenbank** und **keine Laufzeit-Abhängigkeiten**. Ausgeliefert werden direkt die Quelldateien (`index.html`, `styles.css`, `js/*.js`). Werkzeuge werden ausschließlich für Linting, Secret-Scanning und automatisierte Tests benötigt.

---

## Voraussetzungen

| Werkzeug | Zweck |
|---|---|
| **Windows + PowerShell 5.1** (oder PowerShell 7) | Ausführen des lokalen Servers `serve.ps1` |
| **Microsoft Edge** (oder **Google Chrome**) | Browser-Tests über Playwright (kein separater Browser-Download nötig) |
| **Node.js** (empfohlen v20+; CI nutzt v26) | ESLint (`npm run lint`) und Secretlint (`npm run secret-scan`) |
| **Python 3.12+** | `pytest`, Playwright, `audit.py`, `readme_screenshots.py` |

---

## Abhängigkeiten installieren

```powershell
# 1. Node-Werkzeuge (ESLint + Secretlint)
npm ci

# 2. Python-Testumgebung
python -m venv .venv
.venv\Scripts\pip install -r tests\requirements.txt
```

Optional für lokale PowerShell-Prüfung (entspricht dem CI-Schritt):

```powershell
Install-Module PSScriptAnalyzer -Scope CurrentUser -Force
```

---

## Lokalen Entwicklungsserver starten

```powershell
# Standardstart auf http://127.0.0.1:4173/ (öffnet Browser)
.\start.bat

# Ohne Browserfenster oder auf anderem Port
powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1 -Port 4173 -NoBrowser
```

### Relevante Umgebungsvariablen

| Variable | Standard | Wirkung |
|---|---|---|
| `WOCHE_DATA_DIR` | `%LOCALAPPDATA%\woche` | Verlegt den Ordner für `state.json` und `backups/` (ideal für isolierte Tests) |
| `WOCHE_SHARED_STATE` | aktiv (`on`) | Mit `off` wird die Zustands-API `/api/state` abgeschaltet (reiner `localStorage`-Betrieb) |
| `WOCHE_BACKUP_INTERVAL_SECONDS` | `600` | Mindestabstand zwischen zwei automatischen Sicherungen in Sekunden |
| `WOCHE_BROWSER` | `msedge` | Browser-Kanal für Playwright-Tests (`msedge`, `chrome` oder `chromium`) |
| `WOCHE_TEST_PORT` | `4321` | Port für den Testserver in `tests/conftest.py` (nicht `4341` oder `4351` wählen) |

---

## Verfügbare Befehle

```powershell
# JavaScript-Linting (alle Module unter js/)
npm run lint

# Secret-Scan über alle Textquellen (*.js, *.mjs, *.html, *.css, *.ps1, *.py, *.md, *.json, *.yml, *.yaml)
npm run secret-scan

# PowerShell-Statikanalyse
Invoke-ScriptAnalyzer -Path ./serve.ps1 -Severity Error -EnableExit

# Gesamte Testsuite (rund 520+ Tests)
python -m pytest tests -q

# Einzelne Testdatei
python -m pytest tests/test_plan_impact.py -q

# Barrierefreiheit (axe) & 1-Jahres-Performance-Audit -> tests/reports/
cd tests
..\.venv\Scripts\python audit.py

# Screenshots aus der laufenden App neu erzeugen -> docs/user/assets/screenshots/
cd tests
..\.venv\Scripts\python readme_screenshots.py
```

---

**Weiterlesen:** [Architektur & Projektstruktur](architecture.md)



=== docs/developer/extending-and-workflow.md ===
# Erweitern & Entwicklungsworkflow

Diese Anleitung zeigt anhand realer Muster aus der Codebasis, wie du `woche.` sauber erweiterst und Änderungen über Pull Requests einbringst.

---

## Die Anwendung erweitern

### 1. Ein neues reines Fachmodul hinzufügen (Beispiel: `js/plan-impact.js`)

1. **Modul anlegen:** Erstelle `js/<mein-modul>.js` ohne DOM-, `localStorage`- oder `window`-Zugriffe (alle Abhängigkeiten wie `todayKey`, `tasks`, `nowMinutes` als Parameter übergeben).
2. **In `serve.ps1` freischalten:** Trage `"<mein-modul>.js"` in `$allowedModules` (`serve.ps1`, Zeile 462) ein – sonst liefert der Server `404`.
3. **In `tests/test_server.py` registrieren:** Ergänze `"<mein-modul>"` in `BROWSER_MODULES`, damit `test_browser_modules_are_served` die Auslieferung prüft.
4. **In `js/app.js` einbinden & für Tests exportieren:** Importiere die Funktionen oben in `js/app.js` und hänge sie am Dateiende in `Object.assign(window, { … })` an, sodass `page.evaluate(...)` sie direkt testen kann.
5. **ESLint & CI:** `npm run lint`, `tests/eslint.config.mjs` (`js/**/*.js`) und `.github/workflows/quality.yml` (`js/**`) erfassen das neue Modul automatisch.

### 2. Ein neues Aufgabenfeld einführen (Beispiel: `task.deadline`)

1. **Validierung:** Feld in `normalizeState()` (`js/state-model.js`) validieren und seinen Schlüssel in `TASK_FIELDS` aufnehmen (unbekannte Felder bleiben über `passThrough()` zwar erhalten, aber ungeprüft).
2. **Merge:** `js/sync-merge.js` stempelt und mergt neue skalare Top-Level-Felder auf `tasks`, `sessions` oder `ideas` **automatisch** feldweise. *(Wichtig: Flache skalare Felder bevorzugen; verschachtelte Objekte werden als Ganzes verglichen.)*
3. **Aufgabendialog-Konfliktschutz:** Wird das Feld im `#taskDialog` bearbeitet, trage es in `DIALOG_FIELDS` (und ggf. `OCCURRENCE_DIALOG_FIELDS`) sowie in `dialogRecordValues()`, `dialogFormValues()` und `FIELD_LABELS` in `js/app.js` ein.
4. **Export / Import & Migration:** Prüfen, dass ältere Exporte ohne das Feld mit sicherem Standardwert (`null` / `0`) laden. `state.version` bleibt `1`.

### 3. Eine neue Kategorie hinzufügen

1. Eine neue Zeile in `CATEGORIES` in `js/state-model.js` (Schlüssel unveränderlich, `label`, `color`, `ink`).
2. Passendes `<symbol id="i-cat-<schlüssel>">` im SVG-Sprite von `index.html`.
3. Optional typische Stichwörter in `DICTIONARY` (`js/quick-entry.js`) und Test-Update in `tests/test_category_search.py`.

### 4. Zustandsänderungen, Fokus & UX-Konventionen

- Nach jeder Zustandsänderung `saveState()` und `renderAll()` aufrufen – **nie** beim Rendern speichern.
- Destruktive oder verschiebende Aktionen mit **Toast + ID-basiertem Rückgängig** versehen (vor dem Zurücksetzen prüfen, ob die Aufgabe noch unverändert ist – keine alten Objekte blind zurückschreiben).
- Neue `<dialog>`-Fenster in `closeDialogNow()` (`js/app.js`) registrieren, damit `Esc` und `Alt+Q` konsistent funktionieren.
- Den Fokus beim Öffnen eines Dialogs **synchron** direkt nach `showModal()` setzen (kein verzögertes `setTimeout`, um Fokus-Rennen zu vermeiden).
- Bestehende Designsystem-Tokens (`styles.css`: `--bg`, `--surface`, `--ink`, `--lime`, `--sand`, `--danger`, `--focus-ring`) für Hell- und Dunkelmodus sowie `prefers-reduced-motion` nutzen.

---

## Git- & Pull-Request-Workflow

### Branch-Konventionen

Basis für alle Entwicklungsarbeiten ist `develop` (Releases wandern von `develop` nach `main`):

| Präfix | Verwendung | Beispiel |
|---|---|---|
| `feat/` | Neue Funktionen | `feat/visual-reschedule-impact` |
| `fix/` | Fehlerbehebungen | `fix/task-dialog-concurrency` |
| `refactor/` | Struktur- oder Code-Bereinigung ohne Funktionsänderung | `refactor/organize-javascript-files` |
| `docs/` | Dokumentationsänderungen | `docs/separate-user-developer-documentation` |

### Checkliste vor jedem Pull Request

1. **Tests & Qualität lokal grün:**
   - `npm run lint` (0 Fehler)
   - `npm run secret-scan` (0 Funde)
   - `Invoke-ScriptAnalyzer -Path ./serve.ps1 -Severity Error -EnableExit` (falls `serve.ps1` geändert)
   - relevante `pytest`-Dateien (bei Kernänderungen die gesamte Suite)
2. **Dokumentation nachziehen:**
   - Benutzerrelevante Änderungen → `docs/user/`
   - Technische Änderungen → `docs/developer/`
   - UI-Änderungen → Screenshots über `tests/readme_screenshots.py` neu erzeugen (`docs/user/assets/screenshots/`)
   - Wesentliche Änderungen → unter `## [Unreleased]` in [CHANGELOG.md](../../CHANGELOG.md) nach Keep-a-Changelog-Abschnitten (*Added*, *Changed*, *Fixed*, *Improved*, *Security*, *Documentation*)
3. **Pull Request gegen `develop` erstellen:**
   - Klarer Titel mit Conventional-Commit-Präfix (`feat:`, `fix:`, `docs:`, `refactor:`)
   - Beschreibung: Problem, Lösung, geänderte Komponenten, Testergebnisse, ggf. Screenshots und Risiken/Migrationen
   - Auf grünen CI-Workflow (`Quality checks`) warten und erst nach Review mergen.

---

**Weiterlesen:** [Technische Einschränkungen & offene Befunde](technical-limitations.md)



=== docs/developer/persistence-and-synchronization.md ===
# Persistenz & Synchronisierung

`woche.` verfolgt eine Local-First-Architektur mit drei umgesetzten Ausbaustufen (Stufen 0 bis 2 aus [docs/synchronization-analysis.md](../synchronization-analysis.md)):

1. **Stufe 0:** Geschützte Aufgabendialoge gegen veraltete Stände, ID-basiertes Rückgängig, kein Speichern beim Rendern.
2. **Stufe 1 (`js/sync-merge.js`):** Revisionen, feld- und instanzgenaue Zeitstempel, Grabsteine (90 Tage TTL) und konvergenter Merge.
3. **Stufe 2 (`js/shared-store.js` + `serve.ps1`):** Eine gemeinsame lokale JSON-Datei (`%LOCALAPPDATA%\woche\state.json`) für alle Browser und Profile auf demselben Windows-Rechner samt automatischer Backup-Rotation.

---

## Speicherorte im Zusammenspiel

```mermaid
sequenceDiagram
  participant TabA as Browser A (Tab 1)
  participant LS as localStorage (Browser A)
  participant SRV as serve.ps1 (/api/state)
  participant File as state.json + backups/
  participant TabB as Browser B

  TabA->>TabA: saveState(): stampChanges(state, baseline)
  TabA->>LS: neu lesen → mergeStates → schreiben
  TabA->>SRV: PUT /api/state (If-Match: ETag)
  alt ETag passt
    SRV->>File: Backup (≤ 1× / 10 Min) + atomisch (.tmp → File.Replace)
    SRV-->>TabA: 200 OK (neuer ETag)
  else Veralteter ETag (Browser B war schneller)
    SRV-->>TabA: 412 Precondition Failed + aktueller Stand + neuer ETag
    TabA->>TabA: mergeStates(local, remote, baseline)
    TabA->>SRV: erneut PUT /api/state (max. 4 Versuche)
  end
  TabB->>SRV: GET /api/state (If-None-Match: ETag, alle 4 s / Focus)
  SRV-->>TabB: 200 OK (neuer Stand) oder 304 Not Modified
```

- **`localStorage` (`woche.tracker.v1`):** Schneller Offline-Zwischenspeicher und Sofort-Sync zwischen Tabs desselben Browsers über das `storage`-Event.
- **Gemeinsame Datei (`%LOCALAPPDATA%\woche\state.json`):** Verbindet Chrome, Edge, Firefox und unterschiedliche Browserprofile auf demselben Rechner und entkoppelt die Daten vom Port (`B12`).
- **Offline-Fallback:** Ist `/api/state` nicht erreichbar (`offline` oder `404`), arbeitet der Browser normal im `localStorage` weiter und synchronisiert beim nächsten erfolgreichen Kontakt nach.

---

## Feldbasierter Merge (`js/sync-merge.js`)

### 1. Automatisches Stempeln (`stampChanges`)
Kein UI-Handler muss Zeitstempel manuell pflegen. `saveState()` vergleicht den aktuellen `state` gegen den zuletzt synchronisierten Snapshot (`baseline`):
- Geänderte Felder erhalten `meta.fields[field] = now`, `meta.rev += 1`, `meta.updatedAt = now`.
- Geänderte Serientermine erhalten `meta.occ[ruleKey] = now`.
- Neue Datensätze werden vollständig gestempelt.
- Verschwundene Datensätze hinterlassen einen Grabstein in `state.tombstones[collection][id] = now`.

### 2. Zusammenführen (`mergeStates` & `mergeRecord`)
- **Sammlungen:** `COLLECTIONS = ["tasks", "sessions", "ideas"]` werden einzeln über ihre ID vereinigt.
- **Feldvergleich:** Jedes Feld wird über seinen Feld-Zeitstempel verglichen (neuerer Stempel gewinnt; bei Millisekunden-Gleichstand deterministischer Tie-Breaker über `stableStringify`). Ändern zwei Seiten unterschiedliche Felder derselben Aufgabe, bleiben beide erhalten.
- **Konflikterkennung:** Liegt ein gemeinsamer Vorfahre (`base`) vor und beide Seiten haben dasselbe Feld unterschiedlich geändert, wird ein Konflikt gemeldet (der neuere Wert gewinnt, der andere Tab zeigt einen Hinweis).
- **Serien:** Regeländerungen (`repeat` ohne `occurrences`) und einzelne Termine (`occurrences[key]`) werden getrennt gemergt.
- **Grabsteine (`tombstones`, TTL 90 Tage):** Eine Löschung schlägt jede ältere oder gleichzeitig geänderte Kopie (keine stille Wiederbelebung). Nur eine ausdrückliche Wiederherstellung setzt `meta.restoredAt > deletedAt` und schlägt damit den Grabstein. Buchungen (`sessions`) einer gelöschten Aufgabe werden konsistent mitentfernt.
- **Abgeleitete Werte:** Nach jedem Merge berechnet `syncTrackedTime()` `task.spent` neu aus `sessions`. `activeTimer` und `focusTaskId` bleiben lokal aus `local`.

### 3. Mehr-Tab-Konvergenz im selben Browser
- `saveState()` liest vor dem Schreiben `localStorage` neu und führt zusammen.
- Der `storage`-Event-Handler führt zusammen statt zu ersetzen und schreibt nur dann einmal zurück, wenn dieser Tab neuere Daten hält, die dem anderen fehlen. Ein Schutz (`echoWrites`, max. 5 Schreibvorgänge in 2 Sekunden) verhindert Endlosschleifen.

---

## Geschützte Aufgabendialoge (Stufe 0)

Beim Öffnen merkt sich `#taskDialog` den Ausgangszustand (`ui.dialogBase`).
- **Woanders geändert (andere Felder):** Beim Speichern werden die fremden Änderungen übernommen und nur die im Dialog editierten Felder geschrieben.
- **Dasselbe Feld beidseitig geändert:** Der Dialog speichert nicht blind, sondern zeigt pro Konfliktfeld die Wahl (*Deine Eingabe* / *Anderer Tab*) oder *Aktuelle Version laden*.
- **Woanders gelöscht:** Die Aufgabe wird **nie** still neu angelegt; der Dialog bietet *Verwerfen* oder ausdrücklich *Wiederherstellen und speichern* (setzt `restoredAt` inklusive zugehöriger Sessions).

---

## Gemeinsamer Speicher (`js/shared-store.js`) & Backups

- **Abruf:** Beim Start, alle 4 Sekunden bei sichtbarem Tab (`If-None-Match` → `304`) sowie bei `focus` / `visibilitychange`.
- **Schreiben:** Nach Mutationen leicht gebündelt (~0,4 s) per `PUT /api/state` mit `If-Match`. Bei `412` erfolgt automatisch *Merge → erneutes Schreiben* (bis zu 4 Versuche).
- **Beispielwoche:** Ein frischer Browser mit unberührter Beispielwoche (`isDemo: true`) übernimmt die gemeinsame Datei, statt die Demo hineinzumischen.
- **Atomisches Schreiben & Backups (`serve.ps1`):** Schreibvorgänge gehen über `state.json.tmp` und `File.Replace`. Vor dem Überschreiben legt der Server höchstens alle 10 Minuten ein Backup unter `%LOCALAPPDATA%\woche\backups\` an (Rotation auf die letzten 30 Dateien). Eine beschädigte `state.json` wird vor dem Ersetzen immer gesichert.

---

## Bewusste Architekturgrenzen

- **Stufe 3 (Mehrere Geräte / Handy)** ist bewusst nicht umgesetzt (erfordert entweder geräteweise Dateien in einem Sync-Ordner oder ein eigenes Backend – siehe [docs/synchronization-analysis.md](../synchronization-analysis.md)).
- **Top-Level-Felder außerhalb `COLLECTIONS`:** Neue fachliche Daten sollten als skalare Felder an bestehenden Records (`tasks`, `sessions`, `ideas`) oder abgeleitet umgesetzt werden; unregistrierte Top-Level-Listen werden von `mergeStates` nicht recordweise zusammengeführt.

---

**Weiterlesen:** [Lokale Server-API (`serve.ps1`)](api-reference.md)



=== docs/developer/README.md ===
# Entwicklerdokumentation für `woche.`

Zentrale technische Dokumentation für Entwickler und Maintainer von `woche.` – ohne Build-Schritt, ohne Laufzeit-Abhängigkeiten, als native ES-Module mit lokalem PowerShell-Server.

---

## Dokumente im Überblick

| Dokument | Inhalt |
|---|---|
| [Entwicklungsumgebung](development-setup.md) | Voraussetzungen, Node.js & Python einrichten, lokaler Start, Umgebungsvariablen und Befehle |
| [Architektur & Projektstruktur](architecture.md) | Gesamtarchitektur, Mermaid-Diagramm, Modulübersicht (19 ES-Module unter `js/`), Kernprinzipien und Dateistruktur |
| [Datenmodell & Migrationen](data-model.md) | JSON-Schema (`tasks`, `sessions`, `ideas`, `meta`, `tombstones`), gerätelokaler Zustand, 15 Kategorien, `normalizeState` und `passThrough` |
| [Persistenz & Synchronisierung](persistence-and-synchronization.md) | `localStorage`, gemeinsame lokale Datei (`state.json`), ETag/`If-Match`, `412`, feldbasierter Merge, Grabsteine, Dialog-Konflikte und Backups |
| [Lokale Server-API](api-reference.md) | `serve.ps1`-Endpunkte, Datei-Whitelist, Sicherheitsmodell (Host, Origin, `X-Woche-Client`, CSP, Limits) |
| [Testing & CI/CD](testing-and-ci.md) | pytest, Playwright (Edge/Chrome), ESLint, Secretlint, PSScriptAnalyzer, GitHub Actions, Mehr-Tab-/Mehrbrowser-Tests und Screenshot-Skript |
| [Desktop-, Android- & Weekly-Release (Tauri v2)](desktop-mobile-release.md) | Tauri-v2-Architektur, lokaler Build für Windows/macOS/Linux/Android, Auto-Updater-Signing und wöchentlicher GitHub-Release-Workflow |
| [Erweitern & Entwicklungsworkflow](extending-and-workflow.md) | Praxisbeispiele (neues Modul, Aufgabenfeld, Tests, Docs) sowie Branch-Konventionen, Pull Requests, Review und CHANGELOG-Pflege |
| [Technische Einschränkungen & Befunde](technical-limitations.md) | Bekannte technische Grenzen, offene `xfail`-Befunde (`B06`–`B20`) und Architekturgrenzen |

---

## Weitere technische Referenzen

- **[CHANGELOG.md](../../CHANGELOG.md)** — chronologische Änderungshistorie mit PR-Referenzen und technischen Details
- **[docs/feature-ideas.md](../feature-ideas.md)** — langfristiges Produktideen-Backlog mit Multi-Agent-Analysen und Bewertungsmatrizen
- **[docs/synchronization-analysis.md](../synchronization-analysis.md)** — historische Analyse und Stufenplan der Synchronisierung (Stufen 0–3)
- **[docs/lueckenlotse-team-entscheidung.md](../lueckenlotse-team-entscheidung.md)** — Architekturentscheidung zum Lückenlotsen
- **[tests/BERICHT.md](../../tests/BERICHT.md)** — historisches Qualitäts-Audit (Befunde B01–B22, FMEA)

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



=== docs/developer/technical-limitations.md ===
# Technische Einschränkungen & offene Befunde

Diese Seite dokumentiert bekannte technische Grenzen der aktuellen Architektur sowie offene, per `xfail` abgesicherte Befunde aus [tests/BERICHT.md](../../tests/BERICHT.md).

---

## Architektur- & Systemgrenzen

| Bereich | Einschränkung / Bewusste Entscheidung |
|---|---|
| **Gerätegrenze (Stufe 3 offen)** | `serve.ps1` bindet ausschließlich an `127.0.0.1`. Die gemeinsame Datei `%LOCALAPPDATA%\woche\state.json` verbindet Browser und Profile auf *einem* Windows-Rechner, nicht mehrere Geräte oder Smartphones. |
| **Kein Live-Push zwischen Browsern** | Zwischen Tabs *desselben* Browsers wirkt das `storage`-Event sofort. Zwischen *verschiedenen* Browsern erfolgt der Abgleich per Polling (4 s bei sichtbarem Tab) sowie bei `focus`/`visibilitychange`. |
| **Gleichzeitige Änderung desselben Felds außerhalb von Dialogen** | Z. B. gleichzeitiges Drag & Drop in zwei Browsern: Der neuere Feld-Zeitstempel gewinnt (LWW auf Feldebene) mit Hinweis; ein Rückgängig für den verworfenen Wert gibt es nur innerhalb des Aufgabendialogs. |
| **Grabstein-TTL (90 Tage)** | Ein Browser oder ein Backup-Import älter als 90 Tage kann zwischenzeitlich gelöschte Datensätze wiederbeleben, da Grabsteine nach `TOMBSTONE_TTL_MS` ablaufen. |
| **Gerätelokale Zustände** | `activeTimer` und `focusTaskId` (`woche.device.v1`) sowie Ansicht, Theme, Kalendermodus, Weichenstellung-Klappzustand und Tagesrahmen werden bewusst nicht zwischen verschiedenen Browsern synchronisiert. |
| **21-Tage-Horizont** | Kipppunkt (`deadline.js`) und Frist-Dominoeffekte (`plan-impact.js`) berechnen nutzbare Zeit bis 21 Tage voraus. |
| **Plattform & Browser-Tests** | `serve.ps1` benötigt Windows PowerShell 5.1+. Automatisierte Tests laufen gegen Edge und Chrome; Firefox ist im CI mangels Playwright-Binary nicht abgedeckt (die App nutzt ausschließlich Standard-Web-APIs). |
| **Monolith `js/app.js`** | Die Fachlogik ist sauber in 18 reine Module ausgelagert, der DOM-/Event-Controller in `js/app.js` umfasst jedoch > 7.000 Zeilen. Neue Fachlogik gehört strikt in eigene reine Module. |

---

## Offene `xfail`-Befunde (aus `tests/BERICHT.md`)

Diese Befunde sind als `@pytest.mark.xfail(strict=True)` in der Testsuite verankert:

| ID | Testdatei | Beschreibung |
|---|---|---|
| **B06** | `tests/test_state.py` | Beschädigte Daten im `localStorage` werden beim Laden durch die Beispielwoche ersetzt, ohne vorherige lokale Sicherung *(die gemeinsame Datei `state.json` wird vor dem Ersetzen dagegen immer gesichert)*. |
| **B07** | `tests/test_state.py` | Export/Import-Roundtrip: `completedAt: null` / `createdAt: null` wird beim Normalisieren zu `0` bzw. aktuellem Zeitstempel. |
| **B08** | `tests/test_state.py` | Ein laufender Timer älter als 7 Tage wird beim Laden verworfen, statt seine Zeit zu sichern. |
| **B12** | `tests/test_server.py` | Ist Port `4173` belegt, weicht `serve.ps1` still auf den nächsten Port aus und warnt nur in der Konsole *(Daten selbst bleiben dank `state.json` trotzdem erhalten; nur browserlokale Einstellungen hängen am Port)*. |
| **B15** | `tests/test_flows.py` | Löschen im Aufgabendialog nutzt `window.confirm` ohne anschließendes *Rückgängig* (anders als *Loslassen* in der Weichenstellung). |
| **B18** | `tests/test_server.py` | Der synchrone single-threaded Server wird bei einer hängenden TCP-Verbindung bis zum 5-Sekunden-Timeout blockiert. |
| **B20** | `tests/test_flows.py` | Bei blockiertem `localStorage` wird die Speicherwarnung vom nachfolgenden Erfolgs-Toast überdeckt. |
| **Drag (CI)** | `tests/test_flows.py` | Nativer Playwright-Pointer-Drag löst in Edge HTML5-Drag-Events nicht deterministisch aus (nicht-strikter `xfail`; `test_drag_and_drop_event_flow_moves_task` prüft die Handler direkt). |

### Bekannte UI-Kleinigkeiten
- Im Dunkelmodus ist die Beschriftung **„Stoppen“** des Fokus-Buttons kontrastarm.
- `js/app.js` enthält 5 bestehende `window.confirm`-Aufrufe (ESLint-Warnung `no-alert`).
- `renderAll()` rendert neben der aktiven Ansicht derzeit auch ausgeblendete Ansichten (`day`, `week`, `review`), teilt sich aber bereits den einmaligen `planContext`.

---

## Entscheidungs- & Planungsdokumente

- [docs/synchronization-analysis.md](../synchronization-analysis.md) — detaillierte Analyse T1–T7, Optionen A–G und Umsetzungsstand
- [docs/lueckenlotse-team-entscheidung.md](../lueckenlotse-team-entscheidung.md) — Scope-Entscheidungen zum Lückenlotsen
- [docs/feature-ideas.md](../feature-ideas.md) — Produktideen-Backlog für künftige Erweiterungen
- [tests/BERICHT.md](../../tests/BERICHT.md) — vollständiger historischer Audit-Bericht



=== docs/developer/testing-and-ci.md ===
# Testing & CI/CD

Qualitätssicherung in `woche.` kombiniert statische Prüfungen (ESLint, Secretlint, PSScriptAnalyzer) mit einer umfangreichen Browser-Testsuite (pytest + Playwright gegen den echten lokalen Server).

---

## Prüfwerkzeuge & Befehle

```powershell
# 1. JavaScript-Linting (Regeln in tests/eslint.config.mjs)
npm run lint

# 2. Secret-Scan über alle Textquellen (Konfiguration in .secretlintrc.json)
npm run secret-scan

# 3. PowerShell-Statikanalyse für serve.ps1
Invoke-ScriptAnalyzer -Path ./serve.ps1 -Severity Error -EnableExit

# 4. Vollständige Browser- & Unit-Testsuite (~520+ Tests, lokal ~14–16 Min)
python -m pytest tests -q

# 5. Einzelne Testdatei gezielt ausführen
python -m pytest tests/test_plan_impact.py -q
```

- **Browser-Auswahl:** Standard ist das installierte Microsoft Edge (`WOCHE_BROWSER=msedge`). Mit `$env:WOCHE_BROWSER = "chrome"` läuft die Suite in Chrome.
- **Port-Ausweichen:** Läuft bereits ein Server auf `4321`, setze `$env:WOCHE_TEST_PORT = "4377"` (nicht `4341` oder `4351` – `test_server.py` nutzt diese für Shutdown-Tests).
- **Datenschutz im Testlauf:** `tests/conftest.py` startet `serve.ps1` standardmäßig mit `WOCHE_SHARED_STATE=off` und einem temporären `WOCHE_DATA_DIR`. Die echte `%LOCALAPPDATA%\woche\state.json` wird nie berührt.

---

## Aufbau der Testsuite (`tests/`)

Alle 28 Testdateien steuern die echte App im Browser; reine JS-Module werden über `window.*` per `page.evaluate` deterministisch unit-getestet:

| Bereich | Testdateien |
|---|---|
| **Planung & Assistenten** | `test_plan_impact.py` (Sehendes Umplanen), `test_deadline.py` (Kipppunkt), `test_gap_pilot.py` (Lückenlotse), `test_triage.py`, `test_triage_collapse.py`, `test_overdue_details.py` (Weichenstellung), `test_insights.py` (Wochen-Wetter), `test_quick_entry.py` (Schnellzeile) |
| **Kalender, Serien & Zeit** | `test_calendar.py`, `test_recurring.py`, `test_time_tracking.py`, `test_datetime.py`, `test_day_transition.py` (Mitternacht, DST, Zeitzonen via Playwright Fake-Clock) |
| **Fokus, Suche & Ideen** | `test_focus_today.py`, `test_focus_day_selector.py`, `test_focus_search.py`, `test_day_week_search.py`, `test_category_search.py`, `test_categories.py`, `test_ideas.py` |
| **Sync, Server & State** | `test_sync_merge.py` (Revisionen, Grabsteine, 2-Tab-Merge), `test_dialog_concurrency.py` (Stufe 0 Konflikte), `test_shared_state.py` (`GET/PUT /api/state`, ETag/412, Sicherungen, **Edge + Chrome parallel**), `test_server.py` (Security, Whitelist, Module unter `js/`), `test_state.py` |
| **UI, Flows & Shortcuts** | `test_flows.py`, `test_dialog_shortcut.py` (`Alt+Q` / `Esc` / Close-Guard), `test_design.py` (Layout, Kontraste, Responsivität) |

### Besondere Testmuster

- **Mehr-Tab- & Mehrbrowser-Tests:** Nutzen zwei `Page`-Objekte im selben `BrowserContext` (für `storage`-Events) bzw. zwei getrennte Browser (Edge & Chrome gegen einen temporären `WOCHE_DATA_DIR`-Server in `test_shared_state.py`).
- **Fake-Clock:** Zeitabhängige Tests (Mitternacht, Sommer-/Winterzeit, Timer-Split) nutzen `page.clock.install(...)` und `page.clock.fast_forward(...)`. Unter Fake-Clock darf nicht auf `requestAnimationFrame` gewartet werden – dafür existiert `wait_for_condition()` in `tests/conftest.py`.
- **`xfail(strict=True)`-Konvention:** Dokumentiert bekannte, noch offene Befunde aus [tests/BERICHT.md](../../tests/BERICHT.md). Wird ein Befund behoben, meldet pytest `XPASS` als Fehler – dann die `xfail`-Markierung entfernen, damit der Test als normaler Regressionstest weiterläuft.

---

## Audit & Screenshots erzeugen

```powershell
cd tests

# Barrierefreiheit (axe-core) + 1-Jahres-Performance-Audit -> tests/reports/
..\.venv\Scripts\python audit.py

# Alle 25 Screenshots aus der laufenden App neu erzeugen -> docs/user/assets/screenshots/
..\.venv\Scripts\python readme_screenshots.py
```

`tests/readme_screenshots.py` startet `serve.ps1` auf Port `4392` mit eingeschaltetem gemeinsamem Speicher in einem temporären Ordner, stellt die Fake-Clock fest auf Mittwoch, 18.11.2026, 10:15 (`Europe/Berlin`), lädt erfundene Beispieldaten (keine echten Nutzerdaten) und speichert alle Screenshots direkt nach `docs/user/assets/screenshots/`.

---

## CI/CD (GitHub Actions)

Der Workflow [`.github/workflows/quality.yml`](../../.github/workflows/quality.yml) läuft auf `windows-latest` (`timeout-minutes: 30`, `WOCHE_BROWSER: msedge`) bei Pull Requests auf Code-, Test- oder Konfigurationsänderungen sowie per `workflow_dispatch`:

1. `npm ci`
2. `npm run lint` (ESLint)
3. `npm run secret-scan` (Secretlint – ersetzt GitHub Secret Scanning im privaten Repo-Tarif)
4. `python -m pip install -r tests/requirements.txt`
5. `Invoke-ScriptAnalyzer -Path ./serve.ps1 -Severity Error -EnableExit`
6. `python -m pytest tests -q`

Dependabot ([`.github/dependabot.yml`](../../.github/dependabot.yml)) hält GitHub Actions, npm- und pip-Abhängigkeiten automatisch aktuell.

---

**Weiterlesen:** [Erweitern & Entwicklungsworkflow](extending-and-workflow.md)



=== docs/feature-ideas.md ===
# Feature-Ideen: Backlog aus der Multi-Agent-Analyse

> **Stand:** 2026-11-24. **Zweck:** langfristiges Produktideen-Backlog für `woche.`. Neue Ideen hier ergänzen, umgesetzte mit PR verlinken.
>
> **Herkunft.** Fünf spezialisierte Subagents haben das Repository unabhängig voneinander gelesen und Ideen entwickelt. Es gab keine Code-Änderungen durch die Agents. Agent 5 hat danach die Ideen der anderen vier geprüft, Behauptungen im Code gegengeprüft und eine Bewertungsmatrix erstellt. Die Auswahl und die Umsetzung habe ich als koordinierende Instanz verantwortet, auf Basis dieses Reviews.
>
> | Agent | Rolle | Schwerpunkt |
> |---|---|---|
> | A1 | Product Strategist & Productivity Expert | Schwächen der Wochenplanung, Nutzungsszenarien |
> | A2 | UX/UI & Interaction Designer | Navigation, Interaktion, Konzepte für Weichenstellung, Ideen-Inbox, Fokus |
> | A3 | Software Architect & Data Engineer | Datenmodell, Synchronisierung, Architektur neuer Funktionen |
> | A4 | Innovation Researcher & Future Planning Specialist | Ungewöhnliche Ideen, hinterfragte Annahmen |
> | A5 | Critical Reviewer & Quality Engineer | Faktencheck, Bewertung, Auswahl, Risiken |
>
> Ähnliche Ideen sind zusammengeführt, die Herkunft steht jeweils dabei (z. B. A1-B = Agent 1, Idee B). Kein Gedanke ist dabei verloren gegangen.

---

## Status auf einen Blick

| Status | Ideen |
|---|---|
| ✅ **Implementiert** | [Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass](#runde-2-sehendes-umplanen--echtzeit-auswirkungs-kompass) (`feat/visual-reschedule-impact`), [Fristen mit Kipppunkt](#1-fristen-mit-kipppunkt), [Sync Stufe 0–2](#16-sync-stufe-0-härten) (`fix/task-dialog-concurrency`, `feat/revision-based-merge`, `feat/local-shared-state-api`), außerdem: [Ideen-Inbox](#v1-ideen-inbox), [Fokus nur heute](#v2-fokus-nur-heute), [Suche in Tag und Woche](#v3-suche-in-tag-und-woche), [Weichenstellung klickbar](#v4-weichenstellung-ganze-zeile-klickbar) |
| ⭐ **Empfohlen (nächste Schritte)** | [Tagesband mit Passform-Echo](#runde-2-backlog-nicht-ausgewählte-ideen-als-langfristiger-produkt-backlog-erhalten) (R2), [Warteschleife & Latenz-Kipppunkt](#runde-2-backlog-nicht-ausgewählte-ideen-als-langfristiger-produkt-backlog-erhalten) (R2), [Wochenfahrplan](#2-wochenfahrplan), [Tagesdrehbuch](#3-tagesdrehbuch-feierabend-realistisch), [Wiedereinstiegs-Zettel](#6-wiedereinstiegs-zettel) |
| ⏸ **Zurückgestellt** | ICS-Termin-Brücke (R2), Globale Spurensuche & Altlasten-Fang (R2), Ideen-Randblatt & Aktiver Rückblick (R2), Atem-Routinen (R2), Wochenrhythmus & Tagesbudget-Profil (R2), Fokus-Bändchen (R2), Entlasten/Wochenvertrag, Zusage-Check (ersetzt durch Sehendes Umplanen), Gelingenszeiten, Lückenstückeln, Überraschungs-Puffer, Huckepack-Anker, Wanderer-Autopsie, Plan-Zwilling |
| ✖ **Verworfen** | Jetzt-Knopf, Schwebe mit Wertkurve, Versprechens-Konto, Ordner-Sync/Backend/CRDT als nächster Schritt, Zwei-Konten-Kraft „Last vs. Lebenspflege“ (R2), Themen-Bündler & Staffel-Fokus (R2), Ein-Klick-Zeitecho „wie geschätzt“ (R2, Kalibrierungs-Risiko) |

---

## Bewertungsmatrix

Bewertet von Agent 5. Skala 1–5, bei **Aufwand** und **Risiko** bedeutet 5 *gering* (also günstig). Σ = Summe, maximal 35.

| # | Idee (Herkunft) | Nutzen | Innovation | Alltag | Machbarkeit | Aufwand | Risiko | Erweiterbar | Σ | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Fristen mit Kipppunkt (A1-B, A2-1, A4-5, A4-7) | 4 | 4 | 4 | 4 | 3 | 3 | 5 | **27** | ✅ implementiert |
| 2 | Wochenfahrplan (A1-A) | 5 | 4 | 4 | 3 | 2 | 2 | 5 | 25 | ⭐ empfohlen |
| 3 | Tagesdrehbuch (A2-3) | 4 | 3 | 4 | 4 | 3 | 4 | 3 | 25 | ⭐ empfohlen |
| 4 | Entlasten / Wochenvertrag (A1-D, A3-4) | 3 | 2 | 3 | 4 | 4 | 3 | 3 | 22 | ⏸ in 2 aufgehen |
| 5 | Zusage-Check / Verdrängungsanzeige (A1-C, A2-5) | 4 | 4 | 3 | 3 | 3 | 3 | 3 | 23 | ⏸ nach 1 und 2 |
| 6 | Wiedereinstiegs-Zettel (A4-2) | 4 | 3 | 4 | 5 | 5 | 3 | 3 | 27 | ⭐ nächster kleiner PR |
| 7 | Gelingenszeiten / Rhythmus-Karte (A1-F, A2-4, A3-1) | 2 | 3 | 2 | 3 | 3 | 2 | 3 | 18 | ⏸ |
| 8 | Lückenstückeln / Teilstücke (A1-E, Teil von A2-1) | 3 | 3 | 3 | 2 | 2 | 2 | 4 | 19 | ⏸ |
| 9 | Jetzt-Knopf (A2-2) | 2 | 2 | 3 | 4 | 4 | 4 | 2 | 21 | ✖ |
| 10 | Überraschungs-Puffer (A4-3) | 3 | 4 | 3 | 3 | 3 | 2 | 3 | 21 | ⏸ |
| 11 | Huckepack-Anker (A4-4) | 3 | 4 | 3 | 3 | 3 | 2 | 3 | 21 | ⏸ |
| 12 | Schwebe mit Wertkurve (A4-1) | 4 | 5 | 3 | 1 | 1 | 1 | 4 | 19 | ✖ |
| 13 | Versprechens-Konto (A4-6) | 3 | 3 | 2 | 3 | 3 | 2 | 3 | 19 | ✖ |
| 14 | Wanderer-Autopsie (A3-2) | 3 | 3 | 2 | 3 | 3 | 4 | 3 | 21 | ⏸ |
| 15 | Plan-Zwilling (A3-3) | 3 | 3 | 2 | 3 | 3 | 4 | 3 | 21 | ⏸ |
| 16 | Sync Stufe 0: härten (A3) | 4 | 2 | 4 | 5 | 5 | 4 | 4 | 28 | ✅ teilweise, Rest ⭐ |
| 17 | Sync Stufe 1: Revisionen und Merge (A3) | 4 | 3 | 3 | 3 | 2 | 3 | 5 | 23 | ⭐ später |
| 18 | Datei-Persistenz über `serve.ps1` (A3-D) | 4 | 3 | 4 | 3 | 2 | 3 | 4 | 23 | ⏸ |
| 19 | Ordner-Sync / Backend / CRDT (A3-E/F/G) | 3 | 3 | 2 | 2 | 1 | 1 | 4 | 16 | ✖ |

**Warum 1 vor 6, obwohl beide 27 Punkte haben:** Der Wiedereinstiegs-Zettel ist Komfort, die Frist mit Kipppunkt schließt dagegen eine echte Lücke im Modell. Bis jetzt ist „Planungstag“ dasselbe wie „Frist“, und die App kann nicht sagen, welches Verschieben folgenlos ist. Außerdem ist 1 die Grundlage für 2 und 5. **Warum 1 vor 2:** Der Wochenfahrplan hat den größten Hebel, ist aber deutlich größer (M–L), und ohne Fristen weiß er nicht, was zuerst muss.

---

## Ausgewählt und implementiert

### 1. Fristen mit Kipppunkt

- **Verantwortlich:** zusammengeführt aus A1 („Spielraum: Frist und Puffer“), A2 („Spätester Start / Rückwärtsplaner“, Favorit von A2), A4 („Kipppunkt – spätester ehrlicher Start“, Favorit von A4, und „Umkehrbar-Markierung“). Ausgewählt von A5.
- **Beschreibung:** Eine Aufgabe kann optional *spätestens fertig* sein. Dafür gibt es ein Feld im Dialog, in der Schnellzeile schreibt man `bis fr`. Daraus rechnet `woche.` den **Kipppunkt**: den letzten Tag, an dem ein Start noch reicht. Die Rechnung plant rückwärts von der Frist, so spät wie möglich, mit der Zeit, die ein Tag wirklich hat. Die Tagesansicht zeigt unter **Fristen im Blick** nur das, was jetzt zählt.
- **Gelöstes Problem:** Bisher gab es nur `day`. „Die Steuer muss bis Freitag raus“ und „die Steuer hätte ich gern am Montag gemacht“ waren nicht zu unterscheiden. Jede Verschiebung wirkte gleich harmlos, bis es zu spät war. Die Weichenstellung schlug sogar Tage nach einer echten Frist vor.
- **Nutzermehrwert:** Aus einer fernen Frist wird eine Startentscheidung („spätestens morgen anfangen“). Das hilft besonders bei Behördengängen, Anträgen und Familienpflichten, also dem Profil dieser App. Die Antwort auf „Was kann ich wann sinnvoll erledigen?“ wird damit vorausschauend, nicht nur rückblickend wie bei der Weichenstellung.
- **Technische Umsetzung:**
  - reines Modul `deadline.js`, Rückwärtsplanung mit Minuten-Arithmetik,
  - Wiederverwendung von `computeGaps` und `neededMinutes` (`free-time.js`), `dailyCapacity` und `buildCalibration` (`insights.js`), `tasksInRange` und `blockOf`,
  - neues optionales Feld `task.deadline`.
- **Konzeptkorrektur durch A5 (umgesetzt):** Freie Lückenzeit ist keine Arbeitskapazität. Ein leerer Samstag hat im Rahmen 07–22 Uhr 15 Stunden „frei“. Nutzbar pro Tag ist deshalb `min(Lücken, Kapazität − feste Termine) − schon geplante flexible Arbeit`. Ohne gelernte Kapazität zählen nur die Lücken, und die App sagt, dass das optimistisch ist.
- **Bewusst nicht enthalten (Scope-Disziplin nach A5):**
  - Monte-Carlo-Wahrscheinlichkeit, Prozentangaben, Uhrzeiten,
  - Teilstücke, automatisches Verschieben, Fristlinie im Board, Badges auf Wochenkarten,
  - Fristen bei Serien, Benachrichtigungen,
  - Änderungen an Prognose oder Lückenlotse.
- **Komplexität:** M. **Abhängigkeiten:** keine neuen. **Risiken und Gegenmaßnahmen:**
  - Scheingenauigkeit: Es gibt nur einen Tag, keine Prozente, und der Hinweis nennt Bedarf und freie Zeit.
  - Kosten pro Rendern: ein Horizont von 21 Tagen, eine Berechnung pro `renderAll`, ein Performance-Test.
  - Alter Build verwirft das Feld: steht im CHANGELOG.
- **Tests:** `tests/test_deadline.py`, 16 Fälle. Sie decken unter anderem ab:
  - zwei Fristen, die sich dieselbe Zeit teilen,
  - nicht genug Zeit, Frist vorbei, Frist weit weg, der Deckel durch die Kapazität,
  - Serien, Normalisierung, Export und Import,
  - Dialog, Schnellzeile („Freitagsgebet“ bleibt Titel), Tagesansicht und Mitternachtswechsel,
  - Weichenstellung, eine unveränderte Prognose und die Renderzeit.
- **Status:** ✅ implementiert in `feat/deadline-tipping-point`.

#### Konsolidierter Vorschlag (vor der Umsetzung)

| | |
|---|---|
| **Name** | Fristen mit Kipppunkt |
| **Beschreibung** | Optionale Frist je Einzelaufgabe. `woche.` zeigt den letzten Tag, an dem ein Start noch reicht, und hebt in der Tagesansicht nur das hervor, was jetzt zählt. |
| **Gelöstes Problem** | Planungstag und Frist sind bisher dasselbe Feld. Ob ein Verschieben gefährlich ist, sieht man erst, wenn es zu spät ist. |

**Nutzungsszenarien**

1. *Behördenfrist:* Der Reisepass muss bis Donnerstag beantragt sein (4 Std mit Unterlagen). Mittwoch ist bis 18 Uhr Arbeit. → „Fristen im Blick: Reisepass · heute anfangen“, dazu der Knopf *Fokus wählen*.
2. *Zwei Fristen konkurrieren:* Die Steuer bis Freitag (8 Std) und der Pass bis Donnerstag teilen sich dieselben Abende. Die Steuer nimmt die späten Stunden, der Pass muss davor Platz finden. Das sieht man, ohne selbst zu rechnen.
3. *Weichenstellung:* Ein liegen gebliebenes „Angebot schicken“ mit Frist Donnerstag. Der Vorschlag ist nicht mehr der leichteste Tag nächste Woche, sondern ein Tag bis Donnerstag.
4. *Schnell erfasst:* `Kita-Antrag bis fr 1h` in der Schnellzeile.

**UX-Konzept**
- Ein Feld *Spätestens fertig* im Aufgabendialog unter der zeitlichen Bindung, mit Erklärung („Kipppunkt Donnerstag: bis dahin reicht ein Start …“). Bei Serien ist es ausgeblendet.
- Ein Panel **Fristen im Blick** in der Tagesansicht von heute, im Stil der Weichenstellung. Es erscheint nur bei Bedarf.
- Eine leise Zeile in der Tagesliste. Bewusst keine Badges auf den Wochenkarten, dafür ist dort kein Platz (frühere Team-Entscheidung).

**Technische Architektur**
- reines Modul `deadline.js`: `deadlineDays`, `usableMinutes`, `planDeadlines` (Rückwärtsplanung, späteste Frist zuerst), `needsAttention`
- `app.js`: `deadlineModel()` einmal pro `renderAll` (Horizont 21 Tage, `tasksInRange`, `computeGaps`, `dailyCapacity`, `buildCalibration`), Rendern, Dialog, Aktionen
- `quick-entry.js`: `bis <Tag>` vor der Tageserkennung
- `leftover-triage.js`: `planLeftovers` begrenzt Vorschläge auf Tage bis zur Frist

**Betroffene Datenmodelle:** `task.deadline` (ISO-Datum oder `null`, nur Einzelaufgaben) in `normalizeState`, Export und Import. Keine neue Version, ältere Exporte bleiben gültig.

**Implementierungsplan**
1. Modul und Unit-Tests über `page.evaluate`
2. Schema
3. Dialog
4. Schnellzeile
5. Tagesansicht
6. Weichenstellung
7. Tests für Regressionen: Prognose, Mitternacht, Performance
8. Doku

**Risiken:** Scheingenauigkeit, Rechenzeit, Konflikt der Schnellzeilen-Wörter, Kompatibilität mit älteren Builds. Gegenmaßnahmen stehen oben.

### 16. Sync Stufe 0: härten

- **Verantwortlich:** A3, bestätigt von A5.
- **Beschreibung:** Fehler mit mehreren Tabs beheben, ohne neue Infrastruktur. Siehe [synchronization-analysis.md](synchronization-analysis.md).
- **Umgesetzt:** `renderFocus()` speichert nicht mehr beim Rendern (in `fix/focus-mode-today-only`). Vorher schrieben zwei Tabs auf verschiedenen Wochen sich gegenseitig den gesamten Bestand zurück, gemessen wurden 169 Schreibvorgänge in gut einer Sekunde.
- **Offen (empfohlen):**
  - Ein Aufgabendialog soll erkennen, ob die Aufgabe in einem anderen Tab geändert oder gelöscht wurde. Heute legt er eine gelöschte Aufgabe neu an.
  - Rückgängig soll über IDs laufen.
  - Eine Warnung soll erscheinen, wenn die App nicht auf Port 4173 läuft.
- **Status:** ✅ teilweise, Rest ⭐ empfohlen.

### Vorgaben aus dem Auftrag (gemeinsam konzipiert)

Diese Punkte waren gesetzt. Die Agents haben Konzepte und Kritik beigetragen, die in die Umsetzung eingeflossen sind.

#### V1. Ideen-Inbox

- **Herkunft der Umsetzung:**
  - A2: eigener Reiter `5`, globale Taste `I`, Zeilen im Stil der Weichenstellung, Umwandeln über den normalen Aufgabendialog.
  - A3: eigene Liste `state.ideas` statt eines Flags an Aufgaben. Ein Flag hätte etwa 10 Filter gebraucht, und jeder vergessene hätte Prognose und Weichenstellung still verfälscht.
  - A5: Ideen an allen Stellen führen (Normalisierung, Seed, Export, Import), Taste `I` nicht in Eingabefeldern und nicht mit Modifier, archivieren erst nach dem Speichern der Aufgabe, `#` wie in der Schnellzeile als Kategorie statt als zweite Tag-Syntax, Aktiv/Archiv-Umschalter gestrichen.
- **Status:** ✅ `feat/idea-inbox`.

#### V2. Fokus nur heute

- **Herkunft der Umsetzung:**
  - A3: Die Regel liegt zentral im reinen Modul `focus-policy.js`, Kandidaten kommen aus `tasksInRange(heute, heute)`. Für Serientermine zählt der tatsächliche Tag, nicht das Datum in der ID.
  - A5: Die Prüfung steht in `activateFocusTask` *vor* dem Stoppen eines laufenden Timers. Ein Timer von gestern läuft weiter. Der Fokus wird abgeleitet, nicht beim Rendern gespeichert. Ein Test mit zwei Tabs.
  - A2: Die Tagesansicht zeigt immer den Fokus von heute, mit Hinweis.
- **Status:** ✅ `fix/focus-mode-today-only`.

#### V3. Suche in Tag und Woche

- **Herkunft der Umsetzung:**
  - A2: ein gemeinsames Panel für Tag und Woche, `/` in beiden Ansichten.
  - A5 hat den Widerspruch zu V2 aufgedeckt: Bei 3 bis 10 heutigen Aufgaben wäre eine reine Fokus-Suche fast nutzlos. Lösung: Die Suche findet alles im angezeigten Tag bzw. in der angezeigten Woche. Nur Treffer von heute lassen sich als Fokus wählen, die übrigen öffnen die Details.
- **Status:** ✅ `feat/day-week-search`.

#### V4. Weichenstellung: ganze Zeile klickbar

- **Herkunft der Umsetzung:** A2 (Hover, Fokusring, `aria-describedby`). A5 hat einen Fehler im ersten Stand gefunden: Ein Klick in den Zwischenraum der Entscheidungsknöpfe öffnete den Dialog. Außerdem blockierte eine Textauswahl an anderer Stelle der Seite den Klick. Beides ist behoben.
- **Status:** ✅ `fix/triage-row-details`.

---

## Empfohlen

### 2. Wochenfahrplan

- **Verantwortlich:** A1 (Favorit von A1).
- **Beschreibung:** Auf Knopfdruck „Woche durchplanen“ legt `woche.` einen Vorschlag vor, wie die flexiblen Aufgaben der Woche in die echten freien Lücken aller kommenden Tage passen. Dabei darf vorgezogen werden („Do → heute 14:10“). Was nicht passt, wird ehrlich benannt. Man übernimmt pro Aufgabe oder komplett, und nur der Tag ändert sich.
- **Gelöstes Problem:** Kapazität (Weichenstellung), Lücken (Lückenlotse) und Prognose (Wochen-Wetter) rechnen getrennt. Keiner beantwortet, *wann* die Woche realistisch aufgeht.
- **Nutzermehrwert:** Aus dem Aufgabenverwalter wird ein Planungssystem. Am Sonntagabend genügt ein Klick für einen machbaren Plan.
- **Machbarkeit:** hoch. Die Bausteine sind dieselben wie beim Kipppunkt: nutzbare Minuten pro Tag aus `deadlineModel` und Greedy-Verteilung wie in `planLeftovers`. Jetzt kann er fristbewusst sein, weil er Fristaufgaben zuerst und nur bis zu ihrer Frist platziert.
- **Komplexität:** M–L. **Abhängigkeiten:** Fristen (✅). **Risiken:** Gefühl von Bevormundung (deshalb nur Vorschlag mit Rückgängig). Übernommene Uhrzeiten würden flexible Aufgaben fest machen, deshalb nur den Tag setzen.
- **Begründung:** größter Hebel, aber zu groß für denselben PR wie die Fristen. **Nächster großer Schritt.**

### 3. Tagesdrehbuch („Feierabend realistisch“)

- **Verantwortlich:** A2.
- **Beschreibung:** Der Lückenlotse spielt die offenen Aufgaben des Tages in der Reihenfolge der Lücken durch und sagt „Feierabend realistisch 19:40“ bzw. „nach dem Termin um 14:00 wird es eng“. Es ist ein Entwurf, bis man ihn übernimmt.
- **Gelöstes Problem:** „3 Std frei“ sagt nichts über die Reihenfolge des Tages.
- **Nutzermehrwert:** Man sieht den Tag, bevor er passiert.
- **Machbarkeit:** hoch, es ist ein Greedy-Lauf über die vorhandenen `gaps`. **Komplexität:** S–M. **Risiken:** Überschneidung mit dem Kalender, deshalb zuerst nur als Textzeile im Lotsen.

### 6. Wiedereinstiegs-Zettel

- **Verantwortlich:** A4.
- **Beschreibung:** Wer den Timer stoppt, ohne fertig zu sein, kann optional einen „nächsten Schritt“ notieren. Er erscheint beim nächsten Start, im Lückenlotsen und in der Weichenstellung („Steuer – weiter bei: Belege Nov fehlen“).
- **Gelöstes Problem:** Nach einer Unterbrechung kostet der Wiedereinstieg viel Zeit.
- **Nutzermehrwert:** Unterbrechen wird zum sauberen Übergabepunkt, und kleine Lücken werden für große Aufgaben nutzbar.
- **Korrektur durch A5:** A4 wollte `session.note` dafür nutzen. Das ist aber schon die Buchungsnotiz und wird im Zeitprotokoll angezeigt und bearbeitet. Besser ist ein eigenes Feld `task.nextStep`. Es gibt keinen Prompt bei 0 Sekunden oder beim Erledigen, und nichts ist modal.
- **Komplexität:** S. **Status:** ⭐ nächster kleiner PR.

### 17. Sync Stufe 1: Revisionen und Merge

Siehe [synchronization-analysis.md](synchronization-analysis.md), Option C. ⭐ später, wenn mehrere Tabs oder ein Import mit Zusammenführen wirklich gebraucht werden.

---

## Zurückgestellt

| # | Idee | Herkunft | Kurzbeschreibung | Problem | Warum zurückgestellt |
|---|---|---|---|---|---|
| 4 | **Entlasten / Wetter umplanen / Ehrlicher Wochenvertrag** | A1-D, A3-4 | Knopf an einem überbuchten Tag: flexible Aufgaben niedriger Priorität wandern auf leichtere Tage. Bzw. Live-Zähler „realistische Last“ gegen die Kapazität. | Die Prognose diagnostiziert, handelt aber nicht. | Teilfall des Wochenfahrplans (2), ohne Lückenwissen zu ungenau. Geht in 2 auf. |
| 5 | **Zusage-Check / Verdrängungsanzeige** | A1-C, A2-5 | Beim Eintippen einer neuen Aufgabe zeigen, was dadurch kippt („Do wird voll, Angebot passt nicht mehr – lieber Fr?“). | Überbuchung entsteht schleichend beim Zusagen. | Braucht die Modelle aus 1 und 2. 400 Simulationsläufe pro Tastendruck sind unvertretbar. Kann belehrend wirken. Nach 2 als günstiger Folgeschritt („Fahrplan vorher/nachher“). |
| 7 | **Gelingenszeiten / Rhythmus-Karte / Gelingensfenster** | A1-F, A2-4, A3-1 (Favorit von A3) | Aus den Timer-Buchungen lernen, zu welcher Tageszeit welche Kategorie gelingt. Als Heatmap und als Gewichtung im Lotsen. | Die Zeitdaten werden nur als Dauer genutzt. | Nur Timer-Buchungen haben eine Uhrzeit, Nachträge stehen auf Mitternacht. Es braucht Monate an Daten, bis das trägt, und es würde indirekt auch Gebetszeiten bewerten. *Faktencheck A5:* Die Idee wurde früher nicht verworfen, wie A1 und A4 annahmen, sondern steht in der README unter „Mögliche Erweiterungen“. |
| 8 | **Lückenstückeln / Teilstücke** | A1-E, Teil von A2-1 | Eine Aufgabe, die in keine Lücke passt, in Etappen passend zu den realen Lücken teilen. | Große Aufgaben wandern endlos. | Ein neues `parentId` verfälscht die Kalibrierung (`completedEntries`) und füllt das Board. Sinnvoll erst nach 2. |
| 10 | **Überraschungs-Puffer** | A4-3 | Pro Wochentag lernen, wie viel Ungeplantes dazukommt, und es in der Lückenbilanz reservieren. | Tage werden bis zum Rand verplant und kippen um 10 Uhr. | Die Heuristik „`createdAt`-Tag = Planungstag“ hält auch morgens bewusst geplante Aufgaben für ungeplant. Braucht mehr als 4 Wochen Daten. Würde doppelt mit der Kapazität zählen. |
| 11 | **Huckepack-Anker** | A4-4 | Eine flexible Aufgabe an einen festen Termin hängen (während, davor, danach), z. B. ein Formular lesen während des Karatetrainings. | Wartezeit gilt als belegt, obwohl sie nutzbar ist. | Gute Idee, aber was passiert mit Ankern, deren Termin verschoben oder übersprungen wird? Neues Feld `anchor`. Erst nach einer Lösung für verwaiste Anker. |
| 14 | **Wanderer-Autopsie** | A3-2 | Für oft verschobene Aufgaben erklären, *warum*: Last am Tag, verstopfende Termine, zu große Schätzung. | Wanderer werden markiert, aber nicht erklärt. | Braucht ein Verschiebeprotokoll (`deferHistory`), heute gibt es nur einen Zähler. Erst Daten sammeln, dann auswerten. |
| 15 | **Plan-Zwilling** | A3-3 | Für einen Tag zwei Spuren: Plan (wie der Lotse gepackt hätte) gegen Realität (Timer-Sessions). | Abweichungen zwischen Plan und Tag bleiben unsichtbar. | Eine Rückblick-Visualisierung, die keine Entscheidung im Alltag verbessert. Mobil schwer darstellbar. |
| 18 | **Datei-Persistenz über `serve.ps1`** | A3-D | `GET/PUT /api/state` in eine lokale Datei mit ETag. | Daten hängen am Browser und am Port (B12). | Löst viel, braucht aber Server-Änderungen. Gehört nach Sync Stufe 1, siehe Analyse. |

---

## Verworfen

| # | Idee | Herkunft | Kurzbeschreibung | Warum verworfen |
|---|---|---|---|---|
| 9 | **Jetzt-Knopf** | A2-2 | Taste `J`: „Wie viel Zeit? Wo bist du?“ und dann genau eine passende Aufgabe. | Deckt sich weitgehend mit dem Lückenlotsen („frei bis …, das passt“). Kontexte („unterwegs“) gibt es im Datenmodell nicht und müssten gepflegt werden. |
| 12 | **Schwebe mit Wertkurve** | A4-1 (radikal) | Aufgaben ohne Tag, mit Kurve „egal wann“, „wird teurer ab“ oder „verfällt am“. Sie werden täglich in den Lücken neu bewertet. | `day: null` bricht die Grundannahme von `normalizeState`, jeder Ansicht, der Prognose und der Weichenstellung (Aufwand L, Risiko hoch). Das Bedürfnis dahinter decken jetzt die Ideen-Inbox (noch nicht entschieden) und die Frist (muss bis X fertig sein) ab. Der Gedanke „verfällt am“ lebt als möglicher Fristtyp weiter. |
| 13 | **Versprechens-Konto** | A4-6 | Feld `promisedTo` (Person oder Stelle), getrennte Quoten „Wort gehalten gegenüber anderen / gegenüber mir“, *Loslassen* schlägt eine Absage vor. | Namen Dritter stünden im Klartext-Export (Datenschutz). Eine Kennzahl über „Wort halten“ wirkt moralisierend. Der Gedanke „bewusst absagen statt still fallen lassen“ könnte später als Text in der Weichenstellung wiederkommen. |
| 19 | **Ordner-Sync, eigenes Backend, CRDT** | A3-E/F/G | Synchronisierung über OneDrive, einen Server oder Automerge. | Als nächster Schritt überdimensioniert und gegen „alles lokal, keine Abhängigkeiten“. Ein Backend bleibt eine bewusste spätere Option, falls das Handy mitplanen soll (siehe Analyse). |

---

## Weitere Erkenntnisse der Agents (ohne eigene Idee)

**Produkt (A1)**
- Drei Planungsrechner arbeiten nebeneinander, ohne voneinander zu wissen: die Kapazität in der Weichenstellung, die Lücken im Lotsen und die Wochensumme in der Prognose. Fristen mit Kipppunkt sind der erste Baustein, der Lücken und Kapazität zusammenbringt.
- *Faktencheck A5:* Feste Termine fließen sehr wohl als Last in die Prognose ein. Es fehlt dort die Zeitstruktur, nicht die Subtraktion.

**UX (A2)**
- Es gibt drei verschiedene Klickmuster für Zeilen:
  - Karten sind ganz klickbar,
  - Tageszeilen sind ganz klickbar und haben zusätzlich einen Chevron,
  - erledigte Einträge öffnen nur über den Titel.

  Empfehlung: einheitlich „Titel als Button, ganze Zeile klickbar“.
- `article[tabindex][aria-label]` mit Buttons darin: Das Label überdeckt Kategorie und Dauer für Screenreader.
- `.day-task` ist in `styles.css` doppelt deklariert.
- Die alten README-Screenshots zeigten nur drei Reiter (wird in der abschließenden Dokumentation aktualisiert).

**Architektur (A3)**
- `app.js` ist mit über 5000 Zeilen ein Monolith mit 31 Aufrufen von `saveState` und ohne zentrale Mutationsschicht. Empfehlung: zuerst `store.js` mit `mutate(fn)` herausziehen. Das ist die Voraussetzung für Sync Stufe 1.
- `normalizeState` verwirft unbekannte Felder. Jede Schema-Erweiterung geht deshalb in älteren Tabs oder bei einem Rollback verloren. Empfehlung: unbekannte Felder durchreichen.
- Performance mit einem Jahr Daten: `renderAll` liegt geschätzt bei 50–80 ms. Engpässe sind `buildCalibration` (nach A5 mindestens dreimal pro Rendern), die 400 Prognose-Läufe, `syncTrackedTime` und `taskById` (linear). Gegenmittel: Kalibrierung zwischenspeichern, eine ID-Map, alte Wochen archivieren.

**Review (A5)**
- Kein Agent hatte den Tageswechsel bei offener App für seine Idee mitgedacht. Sowohl der Fokus als auch der Kipppunkt hängen davon ab, deshalb haben beide jetzt einen Test mit Fake-Uhr über Mitternacht.
- `loadDayFrame()` liest bei jedem Aufruf `localStorage`.

---

## Multi-Agent-Analyse Runde 2 (2026-11-24): Entdeckung, Diskussion & Auswahl

Auf Basis des neuen Entwicklungsstands (inkl. `js/`-Modularisierung, Sync Stufe 0–2, Fristen mit Kipppunkt, Ideen-Inbox, Fokus-Auswahl in der Tagesansicht, Kategoriensuche, einklappbarer Weichenstellung und `Alt+Q`) haben erneut fünf spezialisierte Subagents das gesamte Repository **unabhängig voneinander** analysiert (Runde 1: 19 eigenständige Ideen) und ihre Ergebnisse anschließend **gemeinsam diskutiert, gebündelt, kritisch geprüft und gewichtet bewertet** (Runde 2).

### Zentrale Erkenntnisse der fünf Agents (Runde 2)

| Agent | Rolle | Wichtigste System- und Alltagserkenntnis |
|---|---|---|
| **A1** | Product Strategist & Productivity Expert | Planungs-Intelligenz wirkt erst *nach* dem Planen; externe Wartezeiten, starre Serien und fehlende Rückkopplung zwischen Ansichten erzeugen Alltagsschmerz. |
| **A2** | UX/UI & Interaction Designer | Die Tagesansicht ist mit bis zu 7 vertikalen Blöcken gesättigt; das Wochenboard hat „blindes“ Drag & Drop ohne Live-Kapazität/Fristgrenze und ohne Tastatur-Alternative; `#dayStrip` und `#forecastDays` sind passiv. |
| **A3** | Software Architect & Data Engineer | `calendar.js`, `free-time.js`, `deadline.js` und `insights.js` rechnen nebeneinander und lösen 4× redundante `buildCalibration`/`dailyCapacity`-Läufe pro `renderAll()` aus; ein gemeinsamer gecachter Planungskontext erlaubt deterministische Auswirkungs-Diffs in `< 1 ms` komplett ohne Monte-Carlo und ohne Schema-Änderung. |
| **A4** | Innovation Researcher & Future Product Designer | Klassische Planer bleiben im Moment der Entscheidung stumm und melden Konflikte erst hinterher; starre Kalender-Serien und fehlende Wartezustände verzerren die Alltagsrealität. |
| **A5** | Critical Reviewer & Technical Feasibility Expert | Bestätigt 4× Doppelberechnung in `renderAll()`, fehlendes Refresh der Kipppunkte bei Tagesrahmen-Änderung, stille Doppelbuchungen beim Verschieben fester Termine in der Weichenstellung und die harte Schutzgrenze: **kein weiteres permanentes Panel in der Tagesansicht**, volle Sync-/Merge-Kompatibilität und 0 Formel-Regressionen. |

### Gewichtete Bewertungsmatrix (Runde 2)

Gewichtung: **Tatsächlicher Nutzermehrwert 25 % · Innovationsgrad 20 % · Alltagstauglichkeit 20 % · Technische Machbarkeit 15 % · Verbesserung der UX 10 % · Langfristiges Potenzial 10 %** (Skala 1–10 pro Kriterium).

| Rang | Cluster / Idee (Herkunft) | Nutzen (25%) | Innov (20%) | Alltag (20%) | Machb (15%) | UX (10%) | Pot (10%) | **Gesamt** | Aufwand | Wartbarkeit | Datenschutz | Tech. Risiko | Abhängigkeiten | Status |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|---|---|
| **1** | **Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass** (A2-2, A3-2, A3-1-Cache; einstimmige Synthese A1–A5) | 9 | 9 | 9 | 8 | 9 | 9 | **8,85** | M | Hoch (reines Modul) | 100 % lokal | Gering–Mittel | Keine | ✅ **Ausgewählt** |
| **2** | **Tagesband mit Live-Passform-Echo** (A2-1) | 8 | 8 | 8 | 9 | 9 | 7 | **8,15** | S–M | Sehr hoch | 100 % lokal | Gering | Keine | ⭐ Empfohlen |
| **3** | **Warteschleife & Latenz-Kipppunkt** (A1-1, A4-2) | 9 | 8 | 8 | 6 | 7 | 8 | **7,85** | M–L | Mittel (6+ Filter) | 100 % lokal | Mittel–Hoch | Schema-Erw. | ⭐ Empfohlen |
| **4** | **ICS-Termin-Brücke** (A5-2) | 9 | 5 | 8 | 7 | 7 | 8 | **7,40** | M | Hoch (isoliert) | 100 % lokal | Mittel (RFC-5545) | Keine | ⏸ Zurückgestellt |
| **5** | **Globale Spurensuche & Altlasten-Fang (> 13 Tage)** (A5-1) | 7 | 5 | 8 | 9 | 8 | 7 | **7,20** | S–M | Sehr hoch | 100 % lokal | Sehr gering | Keine | ⏸ Zurückgestellt |
| **6** | **Ideen-Randblatt & Aktiver Wochenabschluss** (A2-3, A1-4, A5-3) | 7 | 6 | 8 | 8 | 7 | 7 | **7,15** | M | Mittel | 100 % lokal | Gering | Keine | ⏸ Zurückgestellt |
| **7** | **Atem-Routinen / Elastische Pflegezyklen** (A4-1, A1-2) | 7 | 9 | 6 | 4 | 6 | 8 | **6,75** | L | Niedrig | 100 % lokal | Hoch (Sync/Serien) | Umbau `recurrence.js` | ⏸ Zurückgestellt |
| **8** | **Wochenrhythmus & Wochentags-Kapazitätsprofil** (A3-1, A1-3) | 7 | 6 | 6 | 7 | 6 | 9 | **6,70** | M | Hoch | 100 % lokal | Mittel (Kaltstart) | Keine | ⏸ Zurückgestellt |
| **9** | **Fokus-Bändchen & Ein-Klick-Zeitecho** (A2-4, A4-3) | 6 | 5 | 7 | 8 | 7 | 5 | **6,30** | S | Hoch | 100 % lokal | Mittel (Kalibrierung) | Keine | ⏸ / ✖ (Zeitecho) |
| **10** | **Serien-Pulsschlag & 60-Tage-Konflikt-Radar** (A3-4) | 5 | 6 | 5 | 8 | 5 | 5 | **5,65** | S–M | Hoch | 100 % lokal | Gering | Keine | ⏸ Zurückgestellt |
| **11** | **Wortstamm-Schätzkompass & Fokus-Block-Diagnose** (A3-3) | 5 | 6 | 4 | 7 | 5 | 5 | **5,30** | S–M | Mittel | 100 % lokal | Gering | Keine | ⏸ Zurückgestellt |

---

### Runde 2: Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass

> **Status:** ✅ Ausgewählt & umgesetzt in `feat/visual-reschedule-impact` (einstimmige Synthese aus Runde 2, Platz 1 mit **8,85 / 10**).

#### 1. Name der neuen Funktion
**Sehendes Umplanen (Echtzeit-Auswirkungs-Kompass & Barrierefreies Verschieben)**

#### 2. Ausgangsproblem
Alle vier Planungsrechner von `woche.` (Kalender-Kollisionen, freie Lücken, Tageskapazität und Fristen-Kipppunkte) arbeiteten bisher erst *rückwirkend* nach dem Speichern und völlig getrennt voneinander. Wer eine Aufgabe im Wochenboard zog, im Dialog umplante oder in der Tagesansicht verschieben wollte, tat das im Blindflug:
- Überbuchungen fielen erst nach dem Ablegen und Hochscrollen ins Wochen-Wetter auf.
- Terminkollisionen fester Termine blieben beim Verschieben unsichtbar (auch in der Weichenstellung).
- Versteckte **Frist-Dominoeffekte** (eine neue oder verschobene Aufgabe am Donnerstag verdrängt die nutzbare Zeit einer *anderen* Fristaufgabe bis Freitag, deren Kipppunkt dadurch sofort auf heute rutscht) blieben bis nach dem Speichern verborgen.
- Tastatur- und Touch-Nutzer hatten keine direkte Verschiebe-Interaktion ohne volles Bearbeitungs-Modal (bekannte Einschränkung im README); `#dayStrip` und `#forecastDays` waren reine Anzeige-Elemente.
- Gleichzeitig berechnete `renderAll()` `buildCalibration()` und `dailyCapacity()` bis zu 4× redundant pro Render.

#### 3. Gelöste Benutzerprobleme
1. **Kein blindes Umplanen mehr:** Schon *bevor* eine Aufgabe abgelegt oder gespeichert wird, zeigt `woche.` ehrlich, ob der Zieltag passt, knapp wird, überbucht ist, einen festen Termin schneidet, eine Frist überschreitet oder eine *andere* Frist zum Kippen bringt.
2. **Konstruktiver Ausweg statt bloßer Warnung:** Bei jedem Konflikt schlägt der Kompass automatisch den frühesten konfliktfreien Alternativtag im 21-Tage-Horizont vor (fristbewusst und werktagsgerecht) – mit einem Klick übernehmbar.
3. **Schnelles, barrierefreies Verschieben überall:** Mit Taste `M` oder dem kompakten Verschieben-Knopf direkt an Aufgaben (Tag und Woche) sowie durch Ziehen von Tagesaufgaben auf den `#dayStrip` gelingt Umplanen in Sekunden per Tastatur, Maus oder Touch – inklusive Rückgängig.
4. **Lebendiges Wochen-Wetter:** Ein Klick auf einen Tag im Wochen-Wetter springt direkt zur jeweiligen Spalte im Wochenboard.

#### 4. Erwarteter Mehrwert
- **Sofort ab Tag 1 wirksam** (kein Kaltstart-Problem: Terminkollisionen, freie Lücken und Frist-Dominoeffekte funktionieren ohne wochenlange Historie; gelernte Kapazität ergänzt ab 5 Tagen nahtlos).
- **Verhindert Überbuchung an der Quelle** statt erst Tage später in der Weichenstellung.
- **Macht die App sogar schneller:** Durch den einmal pro `renderAll()` aufgebauten `PlanningContext` entfallen mehrfache Jahres-Scans.

#### 5. Innovative Komponente
Ein **rein deterministischer `< 1 ms` Constraint-Diff-Simulator** (`js/plan-impact.js`, komplett ohne KI, ohne Cloud, ohne 400 Monte-Carlo-Läufe), der im Moment des Greifens, Navigierens oder Bearbeitens gleichzeitig **vier Dimensionen** gegeneinander abwägt:
1. Feste Terminkollisionen inkl. wiederkehrender Serien (`calendar.js:layoutBlocks`),
2. reale freie Lücken im Tagesrahmen (`free-time.js:computeGaps`),
3. realistische Tageslast gegen gelernte Kapazität (`insights.js`),
4. **Frist-Dominoeffekte über alle anderen offenen Fristaufgaben** (`deadline.js:planDeadlines` vorher vs. nachher).

#### 6. Konkrete Nutzungsszenarien
1. *Frist-Domino erkennen:* Du willst „Keller aufräumen (90 Min)“ auf Donnerstag legen. Der Kompass meldet live: *„Donnerstag wird voll · ‚Steuererklärung‘ (Frist Fr) kippt dadurch auf heute — besser: Sa 28.11. (passt frei)“*. Ein Klick wählt den Samstag.
2. *Doppelbuchung verhindern:* Du verschiebst einen festen Termin `14:00` von Dienstag auf Mittwoch. Im Verschieben-Dialog und beim Drag-Hover meldet Mittwoch sofort `Konflikt` (*„Überschneidet sich mit Arzttermin (14:00–15:00)“*), während Donnerstag `passt` anzeigt.
3. *Tastatur-Verschieben in der Tagesansicht:* Du fokussierst eine offene Aufgabe, drückst `M`, siehst alle 7 Tage der Woche mit Ampel-Pegel und Live-Begründung, drückst `→` auf Freitag und `Enter` – fertig, mit Toast-Undo.
4. *Tagesansicht per Drag & Drop:* Du ziehst eine Aufgabe direkt nach oben auf „Fr“ im `#dayStrip` – alle 7 Tage zeigen sofort ihren Live-Pegel, nach dem Ablegen wandert sie mit Rückgängig auf Freitag.
5. *Fristgrenze sichtbar:* Bei einer Aufgabe mit Frist Donnerstag erscheinen Freitag–Sonntag im Verschieben-Dialog und im Wochenboard sanft schraffiert (`nach Frist Do`), bleiben aber ohne Bevormundung wählbar.

#### 7. UX/UI-Konzept
- **Null neue permanente Panels in der Tagesansicht** (strikte Einhaltung der Sättigungs-Schutzgrenze).
- **Kompakter „Aufgabe verschieben“-Dialog (`#moveDialog`):** Erreichbar über Taste `M` (bei fokussierter Aufgabe) oder einen dezenten Verschieben-Button an offenen Aufgaben in Tag & Woche. Zeigt die 7 Tage der aktuellen Woche (mit `←`/`→`-Wochenwechsel und optionalem Datumsfeld) als präzise Knöpfe mit 3-px-Pegellinie, Kurzstatus (`passt` / `knapp` / `voll` / `Konflikt` / `nach Frist`), darunter eine ruhige `aria-live="polite"`-Auswirkungszeile mit 1-Klick-Alternativtag. Unterstützt `Esc` und `Alt+Q`.
- **Feine 3-px-Kapazitätspegel & Live-Drag-Feedback:** Bestehende Spaltenköpfe (`.day-head`) im Wochenboard und Tagesknöpfe im `#dayStrip` tragen eine dezente Haarlinie für die aktuelle Auslastung. Beim Ziehen einer Aufgabe leuchten alle 7 Ziele sofort mit ihrem Live-Impact auf (`data-drop-impact`), inkl. kompakter Statuszeile und dezenter Frist-Schraffur.
- **Live-Auswirkungszeile im Aufgabendialog (`#taskImpactHint`):** Eine ruhige Statuszeile unter Tag/Uhrzeit/Dauer/Frist mit sofortigem Feedback und optionalem 1-Klick-Alternativ-Button.
- **Klickbares Wochen-Wetter:** Jeder Tag in `#forecastDays` wird zum `<button>`, der zur Spalte scrollt und sie kurz hervorhebt.
- **Weichenstellung:** Feste Termine mit Überschneidung am vorgeschlagenen Zieltag erhalten eine leise Konflikt-Markierung.
- **Designsystem:** Ausschließlich bestehende CSS-Variablen (`--lime`, `--amber`, `--danger`, `--ink`, `--line`), Hell- und Dunkelmodus, `prefers-reduced-motion`, vollständige Tastatur- und Screenreader-Unterstützung.

#### 8. Technische Architektur
- **Neues reines Modul `js/plan-impact.js`** (ohne DOM, ohne Storage, in `serve.ps1:$allowedModules` freigeschaltet und auf `window` für Unit-Tests exportiert):
  - `buildPlanningContext({ tasks, sessions, todayKey, frame, horizonDays, calibration, capacity, tasksInRangeFn })`
  - `evaluateTaskPlacement(context, draft, options)`
  - `evaluateWeekTargets(context, task, weekDays, options)`
  - `suggestBestAlternative(context, draft, options)`
  - `IMPACT_SEVERITY`
- **Caching in `js/app.js`:** `buildPlanningContext` wird genau einmal pro `renderAll()` (gecacht für den aktuellen Render-Durchlauf inkl. `calibration`, `capacity`, `deadlines`, `frame`) aufgebaut und von `deadlineModel`, `gapPilotModel`, `triagePlan`, `currentForecast` sowie dem neuen Impact-UI geteilt.
- **Mitternacht & Tagesrahmen:** `handleDayChange()` und Änderungen an `gapPilotFrame` aktualisieren den Planungskontext und ggf. geöffnete Dialog-Auswirkungen sofort.

#### 9. Notwendige Datenmodelländerungen
**Keine (Zero-Schema-Change).** Alle Berechnungen sind vollständig aus dem bestehenden Zustand (`tasks`, `sessions`, `dayFrame`) abgeleitet. `state.version` bleibt `1`; `state-model.js`, `sync-merge.js`, `shared-store.js` und Export/Import bleiben unverändert und zu 100 % abwärts- und mehrbrowser-kompatibel.

#### 10. Betroffene bestehende Komponenten
- Neu: `js/plan-impact.js`, `tests/test_plan_impact.py`
- Erweitert: `serve.ps1` (`$allowedModules`), `index.html` (`#moveDialog`, `#taskImpactHint`, `#dayStripImpact`, Tastatur-Hinweis `M`), `styles.css` (Pegel-Haarlinien, Drop-Impact-Zustände, `#moveDialog`, `#taskImpactHint`, Fix für `:focus-visible`), `js/app.js` (gemeinsamer Planungskontext, Verschieben-Dialog + `M`-Shortcut, Drag-Feedback auf Board & `#dayStrip`, Live-Impact im Aufgabendialog, klickbares Wochen-Wetter, Konflikthinweis in Weichenstellung, Tagesrahmen-Refresh).
- Dokumentation: `docs/feature-ideas.md`, `CHANGELOG.md`, `README.md`, `tests/README.md`, Screenshots in `docs/assets/screenshots/`.

#### 11. Implementierungsplan
1. Reines Modul `js/plan-impact.js` entwerfen & in `serve.ps1` whitelisten.
2. Gemeinsamen Planungskontext in `js/app.js` einführen (Performance-Caching + `gapPilotFrame`-Refresh).
3. HTML/CSS für `#moveDialog`, `#taskImpactHint`, `#dayStrip`-Drag, Pegel-Haarlinien und klickbares Wochen-Wetter integrieren.
4. Interaktionen in `js/app.js` anbinden (Taste `M`, Move-Buttons, Dialog-Live-Impact, Board- & DayStrip-Drag, Wetter-Klick, Triage-Konflikthinweis, Mitternachts-Update).
5. Umfassende Unit-, Integrations-, E2E-, Sync-/2-Tab-, Mitternachts- und Performance-Tests in `tests/test_plan_impact.py` schreiben und gesamte Testsuite + ESLint + Secretlint + PSScriptAnalyzer grün fahren.
6. Anwendung lokal starten, visuell prüfen, Screenshots aktualisieren, `CHANGELOG.md` und `README.md` pflegen, PR erstellen.

#### 12. Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Regressionen in bestehenden Rechenmodellen (`insights`, `deadline`, `triage`, `gap_pilot`) | Bestehende Formeln bleiben unverändert; `plan-impact.js` ruft die vorhandenen reinen Funktionen direkt auf. Komplette ~510-Test-Suite wird ausgeführt. |
| Flackern oder Verlangsamung bei schnellen Dialog-Eingaben | Rein deterministische Arithmetik (`< 1 ms`), Basis-Kontext ist gecacht, nur 1–2 Tage werden neu gerechnet. Performance-Test verifiziert `< 5 ms`. |
| Ungetestbares Drag & Drop in Playwright/Edge | Jede Verschiebe- und Impact-Aktion ist vollständig per Tastatur (`M`) und Klick bedienbar; zusätzlich testen wir Drag-Handler + alle Impact-Zustände direkt und über den Dialog. |
| Visuelle Unruhe auf Wochenkarten oder in der Tagesansicht | Keine neuen Badges auf Karten, kein neues Panel in der Tagesansicht; Pegel sind 3 px dezent, Detailtexte erscheinen erst beim aktiven Planen/Verschieben. |
| Veralteter Planungskontext über Mitternacht oder bei Sync aus Tab 2 | Planungskontext wird bei `renderAll()`, `handleDayChange()` und `storage`/Shared-Sync-Updates neu gebaut; offener `#moveDialog` / `#taskDialog` aktualisiert seine Auswirkung live. |

---

### Runde-2-Backlog: Nicht ausgewählte Ideen (als langfristiger Produkt-Backlog erhalten)

Alle 19 in Runde 1 entwickelten Ideen bleiben vollständig dokumentiert:

| ID | Idee (Agent) | Kurzbeschreibung & gelöstes Problem | Einordnung / Begründung |
|---|---|---|---|
| **A2-1** | **Tagesband mit Live-Passform-Echo** (A2) | 44-px-Zeitlineal im bestehenden Lückenlotsen; Hover/Klick auf Aufgabe lässt passende freie Lücken limettenfarben proportional aufleuchten und umgekehrt. | ⭐ **Platz 2 (8,15)** – stärkster nächster UX-Schritt für die Tages-Mikroebene; baut sauber auf demselben `PlanningContext` auf. |
| **A1-1 + A4-2** | **Warteschleife & Latenz-Kipppunkt** (A1, A4) | Optionale Felder `waitingUntil` / `waitingNote` (auf Dritte wartende Aufgaben zählen nicht zur Last und sammeln keine falschen `deferrals`) + `leadDays` (nicht-komprimierbare Post-/Bearbeitungszeit vor der Frist) mit Kipppunkt-Frühwarnung. | ⭐ **Platz 3 (7,85)** – fachlich hervorragend für Behörden/Alltag; zurückgestellt wegen Querschnitts-Filtern über 6+ Module und Schema-Erweiterung. |
| **A5-2** | **ICS-Termin-Brücke** (A5) | Import externer `.ics`-Termine mit Vorschau & Duplikaterkennung plus Wochen-Export als `.ics` fürs Handy. | ⏸ **Platz 4 (7,40)** – hoher Praxisnutzen gegen doppelte Terminpflege, aber eher Utility mit RFC-5545-Kantenfällen. |
| **A5-1** | **Globale Spurensuche (`Strg+K`) & Altlasten-Fang (> 13 Tage)** (A5) | On-Demand-Suche über alle Wochen, Erledigten und Ideen + ruhige Fußzeile in der Weichenstellung gegen die 13-Tage-Klippe. | ⏸ **Platz 5 (7,20)** – sehr sauber und risikoarm, guter kleiner Folge-PR. |
| **A1-4 + A2-3 + A5-3** | **Ideen-Brücke, Ideen-Randblatt & Aktiver Wochenabschluss** (A1, A2, A5) | Rückweg `Aufgabe → Idee` (Wanderer angstfrei parken), optionales Randblatt, aktiver Rückblick (offene Aufgaben verteilen, Kategorien nach Zeit/Anzahl, Serien-Dauer nachjustieren). | ⏸ **Platz 6 (7,15)** – sinnvoll als gezieltes Rückblick-Upgrade ohne Board-Enge. |
| **A4-1 + A1-2** | **Atem-Routinen & Flexible Wochenrhythmen** (A4, A1) | Elastische „Seit-zuletzt“-Pflegezyklen (`cooldown`: frisch/reif/überreif ab letztem Erledigungstag) bzw. Quoten-Routinen (`N× pro Woche`). | ⏸ **Platz 7 (6,75)** – sehr innovativ, aber hoher Umbau in `recurrence.js` und Sync-/Abwärtskompatibilitäts-Risiko. |
| **A3-1 + A1-3** | **Wochenrhythmus & Wochentags-Kapazitätsprofil** (A3, A1) | Hierarchische Empirical-Bayes-Kapazität je Wochentag (Werktag vs. Wochenende) + optionaler Ruhetag-Schutz. | ⏸ **Platz 8 (6,70)** – Caching-Kern bereits im Gewinner enthalten; Wochentags-Modell erst nach genug Historie & ohne Formel-Regressionen sinnvoll. |
| **A2-4** | **Fokus-Bändchen & Ein-Klick-Zeitecho** (A2) | Durchgängige Timer-Pille in der Topbar über alle Ansichten + 1-Klick-Zeitbuchung im Erledigt-Toast. | ⏸ Fokus-Bändchen als kleiner UI-PR denkbar; ✖ **Zeitecho „wie geschätzt“ verworfen**, da es `buildCalibration()` mit künstlichen `1,0`-Werten verfälschen würde. |
| **A3-4** | **Serien-Pulsschlag & 60-Tage-Konflikt-Radar** (A3) | Routinen-Drift-Analyse (Wochentag/Dauer), prospektive 60-Tage-Kollisionsprüfung für Serien und Aktivierung von `windowStart`/`windowEnd` im Lückenlotsen. | ⏸ **Platz 10 (5,65)** – gut für Power-User mit vielen Serien; Teilaspekt Konfliktprüfung bereits in `plan-impact.js` angelegt. |
| **A3-3** | **Wortstamm-Schätzkompass & Fokus-Block-Diagnose** (A3) | Lernende Dauer in Schnellzeile/Dialog aus eigenen Titel-Wortstämmen + Fokus-Block-Realitätscheck aus Timer-Sessions. | ⏸ **Platz 11 (5,30)** – starkes Kaltstart-Problem bei kurzen Alltagstiteln. |
| **A4-3** | **Themen-Bündler & Staffel-Fokus** (A4) | Verstreute Klein-Aufgaben gleicher Kategorie bündeln und als Durchlauf-Block abarbeiten. | ✖ **Verworfen** – passt im gemischten Familien-/Alltagsprofil selten; zu viel Optimierungs-Regie. |
| **A4-4** | **Zwei-Konten-Kraft „Last vs. Lebenspflege“** (A4) | Feste Einteilung aller 15 Kategorien in Leistung vs. Auftanken für getrennte Kapazitätskonten. | ✖ **Verworfen** – Definitions-Streit und Pflegeaufwand (selbstkritisch in Runde 2 zurückgezogen). |

---

## Neue Ideen eintragen

Neue Ideen bitte im selben Format ergänzen:

- Name und Herkunft
- Beschreibung mit einem konkreten Alltagsszenario
- gelöstes Problem
- Nutzermehrwert
- Machbarkeit: welche vorhandenen Daten und Module
- Komplexität (S/M/L)
- Abhängigkeiten
- Risiken
- Status mit Begründung

Bei Umsetzung den PR und den CHANGELOG-Eintrag verlinken.



=== docs/lueckenlotse-team-entscheidung.md ===
# Lückenlotse – wie die Idee entstanden ist

Fünf spezialisierte Subagents haben das Repository unabhängig voneinander analysiert: Produkt, UX/UI, Architektur, Innovation und kritisches Review. Die ersten vier arbeiteten parallel. Der Reviewer bekam danach ihre verdichteten Ergebnisse, hat sie gegen den Code geprüft und daraus einen konsolidierten Vorschlag gemacht. Ein direkter Dialog zwischen den Agents fand nicht statt; der Austausch lief über diese Zusammenführung.

## Erkenntnisse der fünf Rollen

| Rolle | Kernerkenntnis | Eigene Idee |
|---|---|---|
| Product Strategist | `dailyCapacity` ist eine einzige Zahl für jeden Tag. Ein Montag mit Karate, fünf Gebeten und Arzt gilt so viel wie ein leerer Samstag. | Freiraum-Budget, Lückenfüller „Was passt jetzt?“, Wochen-Ausgleich |
| UX/UI Designer | Auf Wochenkarten ist kein Platz für weitere Badges; Zeit muss Position sein, Priorität ein Zeichen, Kategorie eine Farbe. | „Tagesfaden“: Hinweis, wenn der Rest des Tages nicht mehr passt |
| Architektur & Daten | Wiederholungen als Regel plus abgeleitete Termine; lokale „HH:MM“ statt UTC; ein gemeinsamer Validator für Laden und Import. | Rhythmus-Check: Einhaltung wiederkehrender Regeln |
| Innovation Researcher | Erst feste Termine machen echte freie Zeit berechenbar – Grundlage für viele weitere Ideen. | **Lückenlotse** (Top 1), Rhythmus-Treue (Top 2) und fünf weitere |
| Critical Reviewer | Freiraum-Budget würde Zeit doppelt zählen (Gebete sind schon in der gelernten Kapazität). Rhythmus-Statistiken brauchen Monate an Daten und würden Gebete bewerten. | Konsolidierung auf Lückenlotse mit engem Umfang |

## Bewertung (1–5, nach Review)

| Idee | Nutzen | Innovation | Alltag | Machbarkeit | Integration | Erweiterbarkeit |
|---|---|---|---|---|---|---|
| **Lückenlotse** (vereint Lückenfüller, Lückenlotse, Tagesfaden-Bilanz) | 5 | 4 | 5 | 4 | 5 | 5 |
| Freiraum-Budget | 4 | 3 | 3 | 2 | 3 | 4 |
| Tagesfaden-Banner | 4 | 3 | 3 | 3 | 3 | 3 |
| Wochen-Ausgleich | 3 | 2 | 3 | 3 | 4 | 3 |
| Rhythmus-Check / -Treue | 2 | 3 | 2 | 3 | 3 | 3 |

## Ausgewählt: Lückenlotse

- **Problem:** Die App weiß, wie viel du an einem Tag schaffst, aber nicht, wann du Zeit hast. Zwischen festen Terminen entstehen viele kleine Lücken, die ungenutzt verstreichen oder überplant werden.
- **Lösung:** Freie Lücken zwischen festen Terminen im Tagesrahmen, ab jetzt; bis zu drei flexible Aufgaben, die realistisch (persönlicher Zeitfaktor) in die nächste Lücke passen; ehrliche Bilanz „offen vs. frei“ und welche Aufgabe in keine Lücke passt.
- **Szenarien:** 14:50, Abholen um 16:00 → „Jetzt frei bis 16:00 · 1 Std 10“, Vorschlag „Keller aufräumen ≈ 40 Min“ (schon viermal gewandert). Zwischen Asr und Maghrib nur 20 Minuten → „Keine Aufgabe passt ganz – Zeit für eine Pause oder einen Teil“. Abends: „Flexibel offen ≈ 5 Std, frei ≈ 3 Std – passt heute nicht ganz; für Projekt Atlas reicht keine Lücke.“
- **UX:** Ein ruhiges Panel in der Tagesansicht über der Weichenstellung, keine Banner, keine automatischen Änderungen. Klick wählt die Fokusaufgabe, der Timer bleibt eine bewusste Entscheidung.
- **Architektur:** reines Modul `free-time.js` (Minuten-Arithmetik, keine Date-Objekte), nutzt `factorFor` aus `insights.js`; `app.js` liefert die festen Blöcke aus Einzelaufgaben und Serien (`expandSeries`) und rendert.
- **Datenmodell:** keine Änderung an Aufgaben. Nur der Tagesrahmen wird pro Browser in `localStorage` (`woche.dayframe.v1`) gemerkt.
- **Aufwand:** ca. 1 PR (Modul ~150 Zeilen, UI ~200 Zeilen, 14 Tests).

## Bewusst nicht umgesetzt

Freiraum-Budget pro Wochentag und Änderungen an der Prognose, automatisches Umplanen, Rhythmus-Statistiken, Reise-Logik, Benachrichtigungen. Der Lückenlotse ist die Grundlage dafür: Konfliktwächter, „ehrlicher Feierabend“ und eine Prognose mit echter freier Zeit können auf `computeGaps` aufbauen.

## Risiken und Gegenmaßnahmen

| Risiko | Gegenmaßnahme |
|---|---|
| Ohne Tagesrahmen sind Lücken bedeutungslos | Standard 07:00–22:00, im Panel änderbar, ungültige Eingaben fallen auf den Standard zurück |
| Gefühl der Kontrolle / Bevormundung | Nur Vorschläge, kein Auto-Start, kein Verschieben, keine Bewertung von Gebeten |
| Ungeeichter Zeitfaktor | Dann zählt die eigene Schätzung, der Text sagt das |
| Überschneidende oder über den Rahmen reichende Termine | Intervalle werden zusammengeführt und auf den Rahmen begrenzt (getestet) |
| Laufender Timer | Zählt bis zu seinem realistischen Ende als belegt und wird nicht vorgeschlagen |



=== docs/synchronization-analysis.md ===
# Synchronisierung: Analyse und Empfehlung

> **Stand der Analyse:** 2026-11-23, Codebasis `develop` (`e385247`) plus der PR-Stapel dieses Projekts (Weichenstellung, Fokus nur heute, Suche, Ideen-Inbox, Fristen). Die Ideen-Inbox ergänzt `state.ideas`, die Fristen `task.deadline`. Beide werden wie alle anderen Daten über den gemeinsamen Schlüssel `woche.tracker.v1` gespeichert und unterliegen denselben Regeln. **Zweck:** Entscheidungsgrundlage für eine mögliche spätere Umsetzung. **Umfang:** nur Analyse. In diesem Projekt wurde **keine** Synchronisierungsinfrastruktur gebaut und nichts an Server oder Speicherformat geändert. Einzige Ausnahme ist ein Fehler aus Abschnitt 3.1, den der Branch `fix/focus-mode-today-only` behebt, weil er den Fokusmodus direkt betrifft: Die App speicherte beim Rendern.
>
> **Methode:** Agent 3 (Software Architect & Data Engineer) hat den Code gelesen, Agent 5 (Critical Reviewer) hat die Kernaussagen stichprobenartig gegengeprüft. Ich habe die wichtigsten Stellen danach selbst verifiziert: `saveState`, den `storage`-Handler, `saveTaskFromForm`, `serve.ps1`. Funktionsnamen statt Zeilennummern, weil sich Zeilen mit jedem PR verschieben. **Ausgeführt** wurde ein Mehr-Tab-Szenario (T6, siehe unten). Wo ein Verhalten nur aus dem Code abgeleitet ist, steht *abgeleitet*.

---

## Umsetzungsstand (2026-11-23, zweiter Teil)

Die Empfehlung ist bis einschließlich **Stufe 2** umgesetzt. Diese Datei bleibt die Entscheidungsgrundlage, die Abschnitte 1 bis 5 beschreiben den Stand *vor* der Umsetzung. Die Befunde T1 bis T7 sind dort als Ist-Zustand stehen geblieben.

| Stufe | Branch / Modul | Stand |
|---|---|---|
| 0: Dialoge absichern, Rückgängig über IDs, Schreiben koordinieren | `fix/task-dialog-concurrency` (`js/app.js`) | **umgesetzt.** T1–T4 und B16 behoben und getestet (`tests/test_dialog_concurrency.py`). Warnung bei Ausweich-Port (B12) nicht gebaut: Die gemeinsame Datei macht die Daten vom Port unabhängig. |
| 1: Revisionen und Merge | `feat/revision-based-merge` (`js/sync-merge.js`) | **umgesetzt.** Zeitstempel je Feld und je Serientermin, Grabsteine (90 Tage), feldbasierter Merge, unbekannte Felder bleiben erhalten, Import mit *Zusammenführen*, Timer und Fokus gerätelokal (`woche.device.v1`). |
| 2: lokale Datei über `serve.ps1` | `feat/local-shared-state-api` (`serve.ps1`, `js/shared-store.js`) | **umgesetzt.** `GET/PUT /api/state` mit ETag/If-Match, `412` → zusammenführen → erneut schreiben, atomisches Schreiben, Sicherungen mit Wiederherstellung, Validierung, Längenlimit, Origin-, Host- und Header-Prüfung. |
| 3: mehrere Geräte | – | nicht umgesetzt, nur bei echtem Bedarf (siehe 5). |

**Bewusste Abweichungen von der Empfehlung**

- **Fehlende Zeitstempel = 0, nicht Ladezeitpunkt.** Abschnitt 5 schlug „fehlende Zeitstempel = Ladezeitpunkt“ vor. Dann hielte aber jeder Browser beim ersten Laden seine eigene Kopie für die neueste. 0 bedeutet „älter als jede echte Änderung“: Beim Umstieg entsteht kein Scheinkonflikt, und jede echte Änderung gewinnt.
- **Kein Web Lock.** Statt „lesen → zusammenführen → schreiben“ in einem Web Lock (asynchron, hätte alle 31 synchronen Aufrufer von `saveState` verändert) ist der Merge **konvergent**. `saveState` liest unmittelbar vor dem Schreiben neu. Verliert ein Tab trotzdem ein Rennen (T7), bemerkt er das am `storage`-Ereignis des anderen, führt zusammen und schreibt genau einmal zurück. Ein Zähler begrenzt das auf 5 Schreibvorgänge in 2 Sekunden. `tests/test_sync_merge.py` misst, dass zwei Tabs nach gleichzeitigen Änderungen zur Ruhe kommen.
- **Gleichzeitig dasselbe Feld außerhalb des Dialogs:** Der neuere Stempel gewinnt, die andere Seite bekommt einen Hinweis. Ein Rückgängig für die verworfene Fassung gibt es nicht. Im Aufgabendialog entscheidet dagegen der Nutzer je Feld.
- **Gelöscht gegen geändert:** Automatisch gewinnt immer die Löschung, nie die Wiederbelebung. Wer seine Änderung behalten will, wählt ausdrücklich *Wiederherstellen*, im Dialog oder im Hinweis. Das setzt `meta.restoredAt`, das den Grabstein überall schlägt.
- **Sicherheitsmodell der API:** Geschützt wird gegen Webseiten (CSRF, DNS-Rebinding: eigener Header, der einen CORS-Preflight erzwingt, Origin- und Host-Prüfung), nicht gegen Programme unter demselben Windows-Konto. Die könnten die Datei ohnehin direkt lesen und schreiben.
- **Firefox:** Die Mehrbrowser-Tests laufen mit Edge und Chrome, weil für Playwright hier kein Firefox installiert ist. Die App nutzt nur Standard-APIs.

---

## Kurzfassung

| Szenario | Gemeinsame Daten? | Wann sichtbar? | Größtes Risiko heute |
|---|---|---|---|
| Mehrere Tabs, gleicher Browser und gleiches Profil | **Ja**, ein `localStorage` je Origin | sofort, über das `storage`-Ereignis | Ein offener Aufgabendialog überschreibt Änderungen des anderen Tabs oder legt eine dort gelöschte Aufgabe neu an |
| Chrome und Firefox auf demselben Rechner | **Nein** | nie | Export/Import *ersetzt* den Zielstand, Arbeit im Zielbrowser geht verloren |
| Zwei Browserprofile | **Nein** | nie | wie oben |
| Zwei Geräte | **Nein** | nie | wie oben. Der Server ist absichtlich nur lokal erreichbar |

**Empfehlung:** Erst härten (Stufe 0, ca. 1–2 PT). Dann Revisionen pro Datensatz mit Merge (Stufe 1, 3–5 PT). Danach optional eine lokale Datei als Speicher über `serve.ps1` (Stufe 2, 3–4 PT). Diese Stufe löst Browserwechsel, Profile und das Port-Problem B12 auf einmal, ohne Cloud. Ein eigenes Backend mit Konto lohnt sich erst, wenn das Handy wirklich mitplanen soll. CRDT-Bibliotheken sind für eine Person überdimensioniert.

---

## 1. Wo und wie Daten heute gespeichert werden

### 1.1 Speicherorte

| Ebene | Befund |
|---|---|
| **In-Memory** | Ein einziges globales Objekt `state` (`app.js`, `let state = loadState()`). Abgeleitete Indizes (`tasksByDate`, Kategorien, Wochen) baut `prepareTaskIndex` bei jedem `renderAll()` neu. Flüchtiger UI-Zustand (`ui.editingId`, offene Dialoge, Rückgängig-Puffer) liegt im Objekt `ui` und wird nie gespeichert. |
| **localStorage** | 7 Schlüssel, alle Klartext-JSON. Siehe 1.2. |
| **sessionStorage, IndexedDB, Cookies, Service Worker, Cache API** | **Nicht verwendet.** Der einzige Netzwerkaufruf der App ist `POST /__shutdown`. |
| **Server (`serve.ps1`)** | **Keine Datenhaltung.** Er liefert eine Whitelist statischer Dateien per GET/HEAD aus, beantwortet `/__health` und das abgesicherte `POST /__shutdown`. Request-Bodies liest er nicht. Er bindet nur an `127.0.0.1` und lehnt fremde `Host`-Header mit 421 ab. |
| **Export/Import** | Eine JSON-Datei, die der Nutzer selbst ablegt. Der Import **ersetzt** den gesamten Bestand nach einer Vorschau. Ein Zusammenführen gibt es nicht. |

### 1.2 localStorage-Schlüssel

| Schlüssel | Inhalt | Im `storage`-Sync? |
|---|---|---|
| `woche.tracker.v1` | **Gesamter Datenbestand**: `version`, `tasks`, `sessions`, `ideas`, `focusTaskId`, `activeTimer`, `isDemo` | ja |
| `woche.view.v1` | zuletzt gewählte Ansicht | nein (pro Tab) |
| `woche.calendar.mode.v1` | Kalendermodus Tag/Woche/Monat | nein |
| `woche.dayframe.v1` | Tagesrahmen des Lückenlotsen | nein |
| `woche.theme.v1` | Darstellung Hell/Dunkel/System | nein |
| `woche.backup.exportedAt.v1`, `woche.backup.reminderAt.v1` | Backup-Erinnerung | nein |

### 1.3 Wie geschrieben und gelesen wird

- `saveState()` schreibt **immer den vollständigen Zustand** (`JSON.stringify(state)`). Vorher liest es nicht neu. Es gibt **keine Revision, kein `updatedAt`, keine Sperre**. Im Code gibt es 31 Aufrufer.
- `loadState()` liest einmal beim Start. `normalizeState()` prüft jedes Feld und **verwirft unbekannte Felder**, auch unbekannte Listen auf oberster Ebene. Der Import akzeptiert nur `version: 1`.
- Löschungen entfernen Datensätze physisch. Es gibt **keine Grabsteine** (Tombstones), also keine Spur, *dass* etwas gelöscht wurde.
- `activeTimer` (laufender Timer) und `focusTaskId` stehen im fachlichen Zustand, obwohl sie eigentlich gerätelokale Laufzustände sind.

---

## 2. Aktuelles Verhalten je Szenario

### 2.1 Mehrere Tabs im selben Browser und Profil

**Mechanismus.** Jeder Tab hält eine eigene Kopie von `state` im Speicher. Schreibt Tab B, feuert der Browser in allen *anderen* Tabs desselben Origins das `storage`-Ereignis. Der Handler in `app.js`:

```js
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY || !event.newValue) return;
  state = normalizeState(JSON.parse(event.newValue));
  renderAll();
  showToast("Daten aus einem anderen Tab aktualisiert.");
});
```

**Was gut funktioniert**

- Änderungen sind in den anderen Tabs **praktisch sofort** sichtbar, auch in Hintergrund-Tabs.
- Ein laufender Timer erscheint in allen Tabs, weil `activeTimer` Teil des Zustands ist. Er lässt sich überall stoppen.
- Angefangene Eingaben in der Schnellzeile und in Formularen bleiben stehen, weil sie nur im DOM liegen und `renderAll()` sie nicht anfasst.

**Wo Daten verloren gehen oder falsch entstehen können**

| # | Situation | Ergebnis | Beleg |
|---|---|---|---|
| T1 | Tab A hat den **Aufgabendialog offen**, Tab B ändert dieselbe Aufgabe (z. B. den Titel oder den Tag), dann speichert A | A überschreibt mit `Object.assign` **alle Formularfelder** (Titel, Notiz, Tag, Kategorie, Priorität, Schätzung, Uhrzeit, Wiederholung). Die Änderung aus B ist weg (Lost Update). `done` und Buchungen bleiben erhalten. | `saveTaskFromForm` |
| T2 | Tab B **löscht** die Aufgabe, deren Dialog in A offen ist, dann speichert A | `taskById` liefert `null`, und der Code legt eine **neue Aufgabe mit neuer ID** an. Die gelöschte Aufgabe ist ohne ihre Buchungen „wieder da“. | `saveTaskFromForm`, Zweig `else` |
| T3 | Wie T2, aber A klickt im Dialog auf *Löschen* | Bricht stumm ab | `deleteEditingTask` |
| T4 | Tab A bietet nach *Loslassen* „Rückgängig“ an, während B die Aufgabe ändert | Rückgängig setzt das **alte** Objekt wieder ein | `letGoTask` |
| T5 | Beide Tabs stoppen den Timer fast gleichzeitig | Der letzte Schreiber gewinnt. Doppelte Buchungen sind unwahrscheinlich, aber nicht ausgeschlossen (*abgeleitet*) | `stopTimer`, `createTimerEntries` |
| T6 | Tab A und Tab B zeigen **verschiedene Wochen** | Bis `develop` hat `renderFocus()` beim Rendern einen neuen `focusTaskId` gewählt und **gespeichert**. Jeder Tab löst damit im anderen ein `storage`-Ereignis aus, das wieder rendert und wieder speichert: ein Hin und Her ohne Ende. **Nachgewiesen** mit `tests/test_focus_today.py::test_two_tabs_on_different_weeks_do_not_write_back_and_forth`: Mit dem `app.js` aus `develop` schrieb *ein* Tab nach einem einzigen Start und Stopp des Timers in gut einer Sekunde **169-mal** den kompletten Bestand. Schon in einem Tab änderte das bloße Blättern den gespeicherten Fokus. **Behoben in `fix/focus-mode-today-only`:** Der Fokus wird beim Rendern nur noch abgeleitet, nie gespeichert. Der Test zählt jetzt genau die 2 echten Schreibvorgänge. | `renderFocus` |
| T7 | Zwischen `setItem` in B und dem Ereignis in A speichert A | Der ältere Gesamtstand überschreibt den neueren. Das Zeitfenster liegt im Millisekundenbereich und ist selten. | `saveState` |

Theme, Ansicht, Kalendermodus und Tagesrahmen werden bewusst **nicht** zwischen Tabs abgeglichen. Jeder Tab behält seine Ansicht.

### 2.2 Chrome und Firefox auf demselben Rechner

Jeder Browser hat seinen **eigenen** `localStorage`. Daten teilen sie nicht, und keine Änderung wird je im anderen Browser sichtbar. Beim Start zeigt der zweite Browser die Beispielwoche.

Der einzige Weg von einem Browser zum anderen ist **Export → Import**. Der Import ersetzt den Zielstand vollständig. Alles, was im Zielbrowser seit dem letzten Abgleich passiert ist, geht verloren. Einen Hinweis oder einen Konfliktvergleich gibt es nicht.

### 2.3 Zwei Browserprofile

Wie 2.2: Jedes Profil hat einen eigenen Speicher, auch bei identischer Adresse `http://127.0.0.1:4173`.

### 2.4 Zwei Geräte

Wie 2.2. Zusätzlich ist der Server **absichtlich** nicht im Netz erreichbar: Er bindet an Loopback und prüft den `Host`-Header. Ein Handy im WLAN kommt nicht an die App.

### 2.5 Ein Sonderfall: Daten hängen am Port (Origin)

Der Browser trennt Speicher nach *Origin* (Schema + Host + Port):

- `http://127.0.0.1:4173` ist die Heimat der Daten.
- `http://localhost:4173` lehnt der Server mit 421 ab. Ein zweiter, versehentlicher Origin entsteht so nicht. Das ist gut.
- **Port-Ausweichen (B12):** Ist 4173 belegt, startet `serve.ps1` auf 4174 usw. Das ist ein **neuer Origin mit leerem Speicher**, und die App zeigt die Beispielwoche. Gewarnt wird nur in der Konsole. Zusätzlich prüft `Test-ExistingWocheServer` nur den Basisport, ein zweiter Start kann also einen dritten Origin erzeugen.
- `index.html` per `file://` ist ein weiterer Origin. In Chrome laden ES-Module dort ohnehin nicht.

Die Daten sind in diesen Fällen nicht kaputt, sie sind nur **unsichtbar**, bis die App wieder über 4173 läuft.

---

## 3. Einschränkungen heute (zusammengefasst)

1. Nur ein Browser und ein Profil auf einem Gerät teilen Daten.
2. Zwischen Tabs gibt es **keinen Merge**, nur „ganzen Zustand ersetzen“. Offene Dialoge und Rückgängig-Puffer arbeiten mit veralteten Daten (T1–T4).
3. Es gibt keine Revisionen, Zeitstempel je Datensatz oder Grabsteine. Ein späterer Merge hat also nichts, woran er erkennen kann, was neuer ist oder was gelöscht wurde.
4. Der Import ersetzt alles und kann nicht zusammenführen.
5. Das Schema verwirft unbekannte Felder: Ein älterer Tab oder ein Rollback löscht neue Felder beim nächsten Speichern.
6. `activeTimer` und `focusTaskId` sind gerätelokal, liegen aber im gemeinsamen Zustand.
7. Origin-Bindung (B12) und das 5-MB-Kontingent von `localStorage` sind Obergrenzen. Bei der Messung in `tests/reports/perf.json` ergaben etwa 1900 Aufgaben und 1400 Sessions rund 0,6 MB. Hochgerechnet wird das Kontingent etwa im dritten Nutzungsjahr knapp (*Schätzung von Agent 3*).

---

## 4. Optionen

Aufwand in Personentagen (PT) für jemanden, der den Code kennt, inklusive Tests.

### A. Tabs härten (storage-Ereignis, BroadcastChannel)

- **Inhalt:**
  - Beim Rendern nicht speichern (erledigt).
  - Der Dialog merkt sich beim Öffnen den Stand der Aufgabe. Wurde sie inzwischen geändert oder gelöscht, zeigt er einen Hinweis („in einem anderen Tab geändert: übernehmen / meine Version behalten“) und legt **keine** gelöschte Aufgabe neu an.
  - Rückgängig arbeitet über IDs statt über alte Objekte.
- **BroadcastChannel:** bringt gegenüber `storage` kaum etwas, weil Reichweite und Origin gleich sind. Nützlich ist er nur für flüchtige Meldungen wie „Timer läuft in einem anderen Tab“.
- **Bewertung:** 1–2 PT · 0 € Betrieb · niedrige Komplexität · hilft nur innerhalb eines Browsers.

### B. Web Locks

- **Inhalt:** `navigator.locks.request("woche-state", …)` serialisiert „lesen → ändern → schreiben“ über Tabs hinweg. Löst T7, aber nicht T1–T4. Sinnvoll erst zusammen mit „vor dem Schreiben neu lesen“ (C).
- **Bewertung:** +0,5–1 PT · 0 € · niedrig.

### C. Revisionen pro Datensatz und Merge

- **Inhalt:**
  - Jede Aufgabe, jede Session und jeder Serientermin bekommt `updatedAt` (und optional `rev`).
  - Löschungen hinterlassen Grabsteine `{ id, deletedAt }`, die nach etwa 90 Tagen ablaufen.
  - `saveState` wird zu „neu lesen → je Datensatz zusammenführen → schreiben“, innerhalb eines Web Locks.
  - `normalizeState` muss die neuen Felder erhalten **und** künftig unbekannte Felder durchreichen.
  - Der Import kann dann **zusammenführen** statt ersetzen.
- **Konfliktregeln, passend zu den Daten von `woche.`:**
  - **Sessions** sind fachlich ein Anhänge-Protokoll: Vereinigung über die ID, Löschung über Grabstein. Ein echter Konflikt ist fast ausgeschlossen.
  - **Aufgaben:** Merge **pro Feld** mit Feld-Zeitstempeln. Ändert A den Titel und B den Tag, bleiben beide Änderungen erhalten. Nur wenn *dasselbe Feld* auf beiden Seiten geändert wurde, gewinnt der neuere Stand, und die App zeigt einen Hinweis mit dem verworfenen Wert und *Rückgängig*. Kein blindes Last-Write-Wins auf ganze Datensätze.
  - **Löschen gegen Ändern:** Die Änderung nach der Löschung gewinnt nicht automatisch. Die App fragt einmal nach („In einem anderen Fenster gelöscht, hier geändert: wiederherstellen?“), weil beide Richtungen Datenverlust bedeuten können.
  - **Serien:** Merge pro Termin (`occurrences[key]`). Regeländerungen an der Serie zählen als ein Feld.
  - **`done`/`completedAt`:** Der frühere Abschluss bleibt bestehen, „wieder geöffnet“ ist eine bewusste, neuere Änderung.
  - **`activeTimer`/`focusTaskId`:** raus aus dem gemeinsamen Dokument in einen gerätelokalen Schlüssel oder mit `deviceId` führen. Sonst stoppt Gerät B den Timer von Gerät A.
- **Bewertung:** 3–5 PT · 0 € · mittlere Komplexität · hohe Zuverlässigkeit bei guter Testabdeckung. **Das ist die Grundlage für alle weiteren Optionen.**

### D. Lokale Datei als Speicher über `serve.ps1`

- **Inhalt:**
  - `GET /api/state` und `PUT /api/state` lesen bzw. schreiben `%LOCALAPPDATA%\woche\state.json`, mit `ETag`/`If-Match`. Geschrieben wird atomar über `.tmp` + Umbenennen, dazu kommen einige rotierende Sicherungen.
  - Bei `412 Precondition Failed`: neu laden, nach C zusammenführen, erneut schreiben.
  - `localStorage` bleibt Offline-Cache und Rückfallebene.
  - Der Server muss dafür Request-Bodies lesen (Längenlimit), Origin und eigenen Header wie bei `/__shutdown` prüfen und die CSP beibehalten (`connect-src 'self'` erlaubt das bereits).
- **Löst:** Chrome gegen Firefox, Profile und das Port-Problem B12, weil die Daten nicht mehr am Origin hängen. Nebenbei auch B06: Beschädigte Daten werden heute ohne Sicherung überschrieben.
- **Bewertung:** 3–4 PT (+ C für saubere Konflikte) · 0 € · mittlere Komplexität · hohe Zuverlässigkeit auf einem Rechner. Der Server arbeitet single-threaded, Schreibvorgänge sind dadurch automatisch nacheinander.
- **Datenschutz:** Klartext-Datei im Benutzerprofil. Sie ist robuster als `localStorage`, das „Website-Daten löschen“ mitnimmt. Die Daten verlassen den Rechner nicht.

### E. Mehrere Geräte über einen synchronisierten Ordner (OneDrive, Syncthing), aufbauend auf D

- **Inhalt:** **Eine Datei je Gerät** (`devices/<id>.json`), keine gemeinsame Datei. Beim Lesen werden alle Gerätedateien nach den Regeln aus C zusammengeführt. Eine einzige gemeinsame Datei würde OneDrive bei gleichzeitigem Schreiben in Konfliktkopien (`state-PCNAME.json`) zerlegen.
- **Bewertung:** +2–3 PT · 0 € mit einem vorhandenen Dienst · mittlere bis hohe Komplexität · mäßige Zuverlässigkeit (Latenz im Minutenbereich, Abhängigkeit vom Sync-Client).
- **Datenschutz:** Die Daten liegen bei Microsoft, bei Syncthing bleiben sie Peer-to-Peer.
- **Einschränkung:** Nur Windows, das Handy ist nicht erreichbar.

### F. Eigenes Backend (z. B. kleiner Node- oder Go-Server mit SQLite, REST und Server-Sent Events)

- **Inhalt:**
  - Revisionen je Datensatz auf dem Server und Delta-Abgleich `?since=rev`.
  - Grabsteine und Live-Push per SSE oder WebSocket.
  - Login, TLS und Backups.
- **Bewertung:** 10–15 PT · 0–5 € im Monat (kleiner VPS) plus laufende Wartung (Updates, Zertifikate, Backups) · hohe Komplexität · hohe Zuverlässigkeit, *wenn* er betrieben wird.
- **Bringt:** echte Mehrgeräte-Nutzung inklusive Handy.
- **Datenschutz:** Die Daten verlassen den Rechner. Das widerspricht dem bisherigen Grundsatz „kein Konto, keine Cloud“ und bräuchte eine bewusste Entscheidung.

### G. CRDT-Bibliothek (Automerge, Yjs)

- **Inhalt:** automatischer Merge pro Feld mit Historie.
- **Bewertung:** 8–12 PT · 0 € · hohe Komplexität. Bricht mit „keine Abhängigkeiten, kein Build“, die Historie wächst, und Export/Import sowie Fehlersuche werden schwerer.
- **Für eine Person mit seltenen echten Gleichzeitigkeiten überdimensioniert.**

### Vergleich

Skala 1–5, 5 = günstig, also geringer Aufwand, geringe Kosten, geringe Komplexität bzw. hohe Zuverlässigkeit.

| Option | Entwicklungsaufwand | Betriebskosten | Komplexität | Zuverlässigkeit | Reichweite |
|---|---|---|---|---|---|
| A Tabs härten | 5 | 5 | 5 | 3 | Tabs |
| B Web Locks | 5 | 5 | 4 | 3 | Tabs |
| C Revisionen + Merge | 3 | 5 | 3 | 4 | Tabs, Import |
| D Lokale Datei | 3 | 5 | 3 | 5 | Browser, Profile, Port |
| E Ordner-Sync | 2 | 4 | 2 | 3 | Windows-Geräte |
| F Backend | 1 | 2 | 1 | 4 | alle Geräte inkl. Handy |
| G CRDT | 1 | 5 | 1 | 4 | je nach Transport |

---

## 5. Empfehlung

**Stufe 0: Härten (1–2 PT, sofort sinnvoll)**
1. ✅ Beim Rendern nicht speichern. Umgesetzt in `fix/focus-mode-today-only`.
2. Den Aufgabendialog gegen veraltete Daten absichern: den Stand beim Öffnen merken und beim Speichern vergleichen. Bei Änderung einen Hinweis zeigen, eine gelöschte Aufgabe **nie** neu anlegen (T1–T3).
3. Rückgängig über IDs (T4).
4. Im Browser warnen, wenn die App nicht auf Port 4173 läuft (B12). `Test-ExistingWocheServer` prüft alle Kandidatenports.
5. Ein Playwright-Test mit zwei Seiten im selben Browserkontext.

**Stufe 1: Revisionen und Merge (3–5 PT)**
Schema mit `updatedAt` je Datensatz und Feld sowie Grabsteinen. `saveState` wird zu „neu lesen → zusammenführen → schreiben“ im Web Lock. `normalizeState` reicht unbekannte Felder durch. Der Import bietet „Zusammenführen“ neben „Ersetzen“ an. `activeTimer` und `focusTaskId` werden gerätelokal.

**Stufe 2: Lokale Datei über `serve.ps1` (3–4 PT)**
Damit sind Browserwechsel, Profile und Port-Ausweichen gelöst, ohne Konto, ohne Cloud und ohne neue Laufzeit-Abhängigkeit.

**Stufe 3: optional, nur bei echtem Bedarf**
Für mehrere Windows-Geräte E (eine Datei je Gerät). Soll das Handy mitplanen, ist F der einzige saubere Weg, als bewusste Abkehr vom Grundsatz „alles lokal“.

**Nicht empfohlen:** G (CRDT) sowie Last-Write-Wins auf ganze Datensätze ohne Hinweis.

### Technische Voraussetzungen im Überblick

| Stufe | Voraussetzungen |
|---|---|
| 0 | keine |
| 1 | Schema-Erweiterung, Migration beim Laden (fehlende Zeitstempel = Ladezeitpunkt), Web Locks (alle aktuellen Browser) |
| 2 | Body-Parsing und atomisches Schreiben in PowerShell 5.1, Pfad im Benutzerprofil, Sicherheitsprüfungen wie bei `/__shutdown`, neue Tests für `test_server.py` |
| 3E | Sync-Client auf allen Geräten, Geräte-ID |
| 3F | Server, Domain/TLS, Authentifizierung, Backup-Konzept, Betriebsverantwortung |

### Risiken der Umsetzung

- **Migration:** Bestehende Daten haben keine Zeitstempel. Die erste Version muss sie beim Laden setzen, ohne Konflikte vorzutäuschen.
- **Rückwärtskompatibilität:** Ein alter Build verwirft neue Felder. Deshalb zuerst „unbekannte Felder durchreichen“ ausliefern, erst danach Felder hinzufügen.
- **Uhrzeit-Drift** zwischen Geräten verfälscht `updatedAt`. Für Stufe 3 sind ein Lamport-Zähler oder serverseitige Revisionen robuster.
- **Testaufwand:** Mehr-Tab- und Mehrgeräte-Szenarien brauchen eigene Playwright-Fixtures.
- **Größe:** Grabsteine und Zeitstempel vergrößern den Bestand. Grabsteine sollten ablaufen.



=== docs/user/data-backup-and-restore.md ===
# Daten, Backup & mehrere Browser

Alle deine Aufgaben, Zeitbuchungen und Ideen bleiben vollständig auf deinem eigenen Computer. Es werden keine Daten ins Internet übertragen, und es gibt kein Benutzerkonto.

![Datenmenü: gemeinsamer Speicher aktiv, Export, Import und Sicherungen](assets/screenshots/datenmenue.png)

---

## Wo deine Daten liegen

Wenn du `woche.` wie empfohlen über **`start.bat`** (oder den Autostart) startest, speichert die App deine Daten automatisch in **einer gemeinsamen Datei auf deinem Computer** – zusätzlich zum Zwischenspeicher deines Browsers.

Das hat zwei große Vorteile im Alltag:
1. **Browser-Daten löschen kostet nichts mehr:** Selbst wenn du im Browser Verlauf und Website-Daten löschst, holt `woche.` beim nächsten Start automatisch deinen vollständigen Stand aus der gemeinsamen Datei zurück.
2. **Alle Browser auf diesem Computer sehen denselben Stand:** Du kannst `woche.` abwechselnd oder gleichzeitig in Chrome, Edge, Firefox oder verschiedenen Browserprofilen nutzen.

Den aktuellen Status siehst du jederzeit oben rechts unter **`…`** → **Deine Daten** (*aktiv*, *nur dieser Browser* oder *nicht erreichbar*).

---

## Mehrere Tabs und Browser gleichzeitig nutzen

Du kannst `woche.` problemlos in mehreren Tabs oder mehreren Browsern auf demselben Computer gleichzeitig geöffnet haben:

- **Änderungen erscheinen automatisch:** Zwischen Tabs desselben Browsers siehst du Änderungen sofort; in einem anderen Browser erscheinen sie nach wenigen Sekunden (oder sofort, sobald du wieder in das Fenster wechselst).
- **Zusammenführen statt Überschreiben:** Änderst du in einem Fenster den Titel einer Aufgabe und in einem anderen Fenster ihren Tag, bleiben beide Änderungen erhalten.
- **Schutz für offene Aufgabendialoge:** Wenn ein anderer Tab eine Aufgabe ändert, während du sie gerade im Dialog bearbeitest, erscheint ein ruhiger Hinweis. Haben beide Seiten dasselbe Feld geändert, entscheidest du je Feld (*Deine Eingabe* oder *Anderer Tab*) – oder lädst mit einem Klick die aktuelle Version.

![Aufgabendialog bei gleichzeitiger Änderung in zwei Tabs](assets/screenshots/konflikt-dialog.png)

- **Gelöschtes bleibt gelöscht:** Wurde eine Aufgabe in einem anderen Fenster gelöscht, legt ein noch offener Dialog sie nicht versehentlich wieder an. Du kannst verwerfen oder sie ausdrücklich samt Zeitbuchungen wiederherstellen.
- **Was je Browser getrennt bleibt:** Ein laufender Fokus-Timer, die gewählte Fokusaufgabe, deine Darstellung (Hell/Dunkel), die gewählte Ansicht und dein Tagesrahmen gelten jeweils pro Browser.

---

## Daten exportieren (persönliches Backup)

Einmal pro Woche erinnert dich `woche.` daran, eine Sicherungskopie außerhalb des Programms abzulegen (z. B. auf einem USB-Stick oder in deinem persönlichen Backup-Ordner).

1. Klicke oben rechts auf **`…`**.
2. Wähle **Daten exportieren**.
3. Speichere die heruntergeladene Sicherungsdatei an einem sicheren Ort.

Sie enthält alle deine Aufgaben, Zeitbuchungen und Ideen.

---

## Daten importieren: Zusammenführen oder Ersetzen

1. Klicke oben rechts auf **`…`** → **Daten importieren**.
2. Wähle eine zuvor exportierte Sicherungsdatei aus.
3. `woche.` zeigt dir zuerst eine **Vorschau** mit Anzahl der Aufgaben, Erledigten, Zeiteinträge, Ideen und dem Zeitraum. Bis zu deiner Bestätigung bleibt dein aktueller Stand vollständig unverändert.
4. Entscheide dich für eine der beiden Möglichkeiten:
   - **Zusammenführen:** Behält deine aktuellen Daten und übernimmt aus der Datei alles, was neu oder neuer ist (ideal zum Abgleich zwischen zwei Computern).
   - **Alle Daten ersetzen:** Stellt exakt den Stand der Datei her und ersetzt alle vorhandenen Wochen.

---

## Automatische Sicherungen wiederherstellen

Wenn du `woche.` über `start.bat` nutzt, legt das Programm vor größeren Änderungen automatisch **Sicherungen der gemeinsamen Datei** an (höchstens alle zehn Minuten, die letzten 30 Stände bleiben erhalten).

Hast du versehentlich etwas überschrieben oder gelöscht:
1. Klicke oben rechts auf **`…`** → **Sicherungen der gemeinsamen Datei**.
2. Wähle einen früheren Zeitpunkt aus der Liste.
3. Es öffnet sich die vertraute Import-Vorschau: Wähle **Zusammenführen** oder **Alle Daten ersetzen**.

---

## Einschränkungen im Alltag

- **Ein Computer:** Die gemeinsame Datei verbindet Browser und Profile auf *demselben* Windows-Computer. Zwischen zwei verschiedenen Computern oder einem Smartphone werden Daten nicht automatisch synchronisiert – dafür steht dir **Export** und **Import → Zusammenführen** zur Verfügung.
- **Ohne lokalen Server:** Öffnest du `index.html` direkt ohne `start.bat`, speichert jeder Browser nur für sich allein, und es stehen keine automatischen Dateisicherungen zur Verfügung.



=== docs/user/faq.md ===
# Häufige Fragen & Einschränkungen

Hier findest du schnelle Antworten auf typische Fragen aus dem Alltag – und eine ehrliche Übersicht, wo `woche.` bewusst Grenzen zieht.

---

## Häufige Fragen

### Warum kann ich eine Aufgabe von morgen oder gestern nicht im Fokus starten?
Der Fokusmodus gehört bewusst dem **Heute**, damit dein Fokus-Panel ruhig bleibt und nicht mit künftigen Aufgaben überläuft. Wenn du eine Aufgabe eines anderen Tages jetzt bearbeiten möchtest, klicke im Hinweis einfach auf **Auf heute legen** (mit *Rückgängig*) oder nutze **Heute anfangen** unter *Fristen im Blick*.

### Warum zeigt das Wochen-Wetter noch „Prognose lernt noch“?
Das Wochen-Wetter rechnet ausschließlich mit deinem eigenen Tempo statt mit Fantasiewerten. Es startet nach **5 erledigten Aufgaben mit erfasster Zeit**. Deine übliche Tageskapazität berechnet `woche.` ab **5 Tagen mit erfasster Arbeit**.

### Verliere ich meine Daten, wenn ich den Browser schließe oder Windows neu starte?
Nein. Deine Daten bleiben dauerhaft erhalten. Wenn du `woche.` über `start.bat` startest, liegen sie zusätzlich in einer gemeinsamen Datei auf deinem Computer – selbst das Löschen von Browser-Daten nimmt sie dann nicht mit. Eine wöchentliche Sicherung über **`…` → Daten exportieren** bleibt für externe Backups trotzdem sinnvoll.

### Werden meine Daten in eine Cloud oder an eine KI geschickt?
Nein. `woche.` läuft zu 100 % lokal auf deinem Computer. Es gibt kein Benutzerkonto, keine Cloud, keine Werbung und keine KI- oder Online-Dienste. Zeitfaktor, Wochen-Wetter, Lückenlotse, Kipppunkt und Sehendes Umplanen sind reine lokale Berechnungen auf deinen eigenen Daten.

### Wie pflege ich Gebetszeiten?
Gebetszeiten legst du am besten als **tägliche wiederkehrende Aufgabe mit fester Uhrzeit** in der Kategorie **Glaube & Gebet** an. Wenn sich die Uhrzeit im Jahresverlauf verschiebt, passt du einfach die Serie (oder einzelne Tage) an. Eine automatische Berechnung nach Standort ist bewusst nicht eingebaut, damit keine Standortdaten benötigt werden und alles ohne Internet funktioniert.

### Wie verschiebe ich Aufgaben auf dem Handy oder ohne Maus?
Drücke bei einer offenen Aufgabe **`M`** oder tippe direkt auf das **Verschieben-Symbol** an der Aufgabe: Es öffnet sich **Sehendes Umplanen** mit allen Tagen der Woche, Auslastung und 1-Klick-Alternativtag. Alternativ kannst du den Tag jederzeit im Aufgabendialog oder über die Weichenstellung ändern.

### Warum stehen beim Löschen einer Aufgabe im Dialog kein „Rückgängig“?
Beim *Loslassen* in der Weichenstellung und beim *Verschieben* bietet der Hinweis direkt **Rückgängig** an. Beim endgültigen **Löschen** im Aufgabendialog fragt `woche.` vorher per Bestätigung nach – eine anschließende Rückgängig-Schaltfläche gibt es dort derzeit nicht. Über **`…` → Sicherungen der gemeinsamen Datei** kannst du im Notfall dennoch einen früheren Stand wiederherstellen.

---

## Alltagsrelevante Einschränkungen

- **Ein Computer (kein Handy-Sync):** `woche.` synchronisiert mehrere Browser und Profile auf *einem* Windows-Computer. Zwischen zwei verschiedenen Geräten (z. B. PC und Smartphone) gibt es keine automatische Synchronisierung; zwischen zwei PCs kannst du per **Export → Import → Zusammenführen** abgleichen.
- **Verzögerung zwischen verschiedenen Browsern:** Zwischen Tabs *desselben* Browsers erscheinen Änderungen sofort. Zwischen zwei *verschiedenen* Browsern (z. B. Chrome und Edge) dauert der Abgleich höchstens wenige Sekunden.
- **Timer und Fokus je Browser:** Ein laufender Timer in Chrome ist in Firefox oder Edge nicht zu sehen.
- **Horizont von 21 Tagen:** Kipppunkte und Frist-Dominoeffekte beim Sehenden Umplanen rechnen bis zu **21 Tage** im Voraus. Weiter entfernte Fristen werden ruhig als *„noch weit weg“* angezeigt.
- **Wiederkehrende Aufgaben:** Du kannst entweder einen einzelnen Termin oder die gesamte Serie ändern (erledigte Termine bleiben dabei geschützt). Eine Option „Dieser und alle folgenden Termine“ gibt es nicht – dafür kannst du die Serie ab einem Tag beenden und neu anlegen.
- **Windows-Server:** Der mitgelieferte lokale Starter (`start.bat`) ist für Windows gedacht. Auf anderen Systemen lässt sich `index.html` zwar im Browser öffnen, dann allerdings ohne gemeinsamen Speicher zwischen Browsern und ohne automatische Sicherungen.
- **Dunkelmodus-Hinweis:** Im Dunkelmodus ist die Beschriftung „Stoppen“ des Fokus-Knopfs derzeit etwas kontrastarm.



=== docs/user/focus-mode.md ===
# Fokusmodus & Suche

Der Fokusmodus hilft dir, eine einzige Aufgabe ruhig am Stück zu bearbeiten – ohne Ablenkung durch den Rest der Woche.

---

## Welches Problem er löst

Wer auf eine lange Wochenliste schaut, springt schnell zwischen fünf Aufgaben hin und her und vergisst nebenbei, wie viel Zeit vergangen ist. Der Fokusmodus holt genau **eine heutige Aufgabe** in den Vordergrund und misst ihre Zeit direkt mit.

---

## Die Fokus-Regel: Fokus gehört dem Heute

Auswählen und starten lassen sich **ausschließlich offene Aufgaben, die für den heutigen Kalendertag geplant sind** – einschließlich heutiger Serientermine und Termine, die du auf heute verschoben hast.

- Aufgaben künftiger Tage oder liegen gebliebene Aufgaben von gestern lassen sich nicht direkt im Fokus starten.
- Möchtest du eine Aufgabe eines anderen Tages jetzt bearbeiten, bietet dir der Hinweis mit einem Klick **Auf heute legen** an (mit *Rückgängig*).
- Ein Timer, der vor Mitternacht gestartet wurde, läuft auch nach Mitternacht weiter, bis du ihn stoppst.

---

## Aufgabe für den Fokus wählen

Du hast vier Wege, eine heutige Aufgabe in den Fokus zu holen:

1. **Auswahlfeld in Tag und Woche:** Sowohl die Tagesansicht als auch die Wochenansicht haben dasselbe Auswahlfeld im Fokus-Panel.
   - In der **Wochenansicht** listet es die offenen Aufgaben von heute.
   - In der **Tagesansicht** listet es genau die offenen Aufgaben des gerade angezeigten Tages. Schaust du einen anderen Tag als heute an, stehen die Aufgaben dort als gesperrt (*„nur heute startbar“*), und ein Hinweis erklärt die Regel.
2. **Play-Knopf an der Aufgabe:** In der Tagesliste von heute hat jede offene Aufgabe direkt einen Play-Knopf.
3. **Vorschlag im Lückenlotsen:** Ein Klick auf eine passende Aufgabe im Lückenlotsen wählt sie direkt im Fokus aus.
4. **Fokus-Suche (`/`):** Schnell filtern und mit `Enter` auswählen (siehe unten).

![Fokus-Panel der Tagesansicht mit Auswahlfeld für die Aufgaben des Tages](assets/screenshots/fokus-auswahl-tag.png)

---

## Fokus-Suche & Kategoriensuche (`#`)

![Fokus-Suche in der Tagesansicht](assets/screenshots/fokus-suche.png)

Drücke in der Tages- oder Wochenansicht **`/`**, um den Cursor direkt ins Suchfeld des Fokus-Panels zu setzen:

- **Volltextsuche:** Filtert offene Aufgaben sofort nach Titel, Kategorie, Notiz, Wochentag und Priorität. Mehrere Wörter werden kombiniert (alle müssen passen), Groß-/Kleinschreibung und Umlaute (`ä`/`ae`, `ö`/`oe`, `ü`/`ue`, `ß`/`ss`) sind egal.
- **Suchbereich:** In der Tagesansicht durchsucht das Feld den angezeigten Tag, in der Wochenansicht die angezeigte Woche. Dein Suchbegriff bleibt beim Wechsel zwischen Tag und Woche stehen. Findet die Tagessuche nichts, bietet sie direkt **In der ganzen Woche suchen** an.
- **Ergebnisse:** Treffer von heute stehen oben – Klick oder `Enter` wählt sie als Fokusaufgabe. Treffer anderer Tage sind als *„nicht heute“* markiert und öffnen stattdessen die Aufgabendetails. `Esc` oder `×` leert die Suche.

### Nach Kategorie suchen mit `#`

![Kategoriensuche mit #Gebe: findet Glaube & Gebet](assets/screenshots/kategorie-suche.png)

Stellst du ein **`#`** voran, sucht `woche.` gezielt nach der **Kategorie** – über ihre sichtbare Bezeichnung und auch abgekürzt:

- `#Gebe` findet **Glaube & Gebet**
- `#Behörde`, `#behoerde` oder `#behorde` findet **Behörden & Papiere**
- `#Kinder` findet **Familie & Kinder**
- `#ausfl` findet **Reisen & Ausflüge**

Gefiltert wird dabei strikt nach der Kategorie, nicht nach zufälligen Wörtern im Titel. Passende Kategorien erscheinen als klickbare Chips über den Treffern und lassen sich mit Suchwörtern kombinieren (z. B. `#gebe koran`).

---

## Möglichkeiten & Einschränkungen

- **Timer läuft über Neuladen weiter:** Du kannst die Seite neu laden oder den Browser schließen und später weiterlaufen lassen – die laufende Zeit geht nicht verloren.
- **Überzeit-Hinweis:** Überschreitet deine erfasste Zeit die geschätzte Dauer, meldet der Fokus-Timer das ruhig, ohne dich zu unterbrechen.
- **Je Browser getrennt:** Ein laufender Timer und die aktuell gewählte Fokusaufgabe gelten jeweils für deinen aktuellen Browser (Tabs desselben Browsers teilen sie; ein zweiter Browser auf demselben Rechner zeigt den laufenden Timer nicht an).

---

**Weiterlesen:** [Zeiterfassung (Timer & manuelles Nachtragen)](time-tracking.md)



=== docs/user/getting-started.md ===
# Erste Schritte

Diese Anleitung erklärt, wie du `woche.` als **installierbare App** (Windows, macOS, Linux und Android) oder klassisch im **Windows-Browser** startest, beendest und nach deinen Wünschen einrichtest.

---

## Option A: Als App installieren (empfohlen)

Du kannst `woche.` wie jedes andere Programm direkt auf deinem Computer oder Android-Handy installieren – ganz ohne Browser-Tabs und ohne Konto.

### Herunterladen
Öffne die **[Release-Seite von `woche.`](https://github.com/TEMKENG/woche/releases/latest)** und lade die passende Datei für dein Gerät herunter:

| Gerät / System | Datei | Hinweise zur Installation |
|---|---|---|
| **Windows** | `woche._…_x64-setup.exe` *(empfohlen)* oder `.msi` (`de-DE`, `en-US`, `fr-FR`) | Doppelklicken und Sprache wählen (**Deutsch**, **English** oder **Français**). Keine Admin-Rechte nötig. Bei der blauen Windows-SmartScreen-Meldung auf *„Weitere Informationen“ → „Trotzdem ausführen“* klicken. |
| **macOS** | `woche._…_universal.dmg` | Öffnen und `woche.` in den Ordner **Programme** ziehen. Beim ersten Start Rechtsklick → *Öffnen*. |
| **Linux** | `.deb` oder `.AppImage` | `.deb` per Software-Center/Doppelklick installieren oder `.AppImage` ausführbar machen. |
| **Android** | `woche-v…-android-arm64.apk` | Auf dem Handy antippen und einmalig *„Aus dieser Quelle zulassen“* bestätigen. |

### Gut zu wissen
- **Automatischer Start mit Windows:** Bei der Windows-Installation (`.exe` und `.msi`) wird `woche.` direkt in den Windows-Autostart eingetragen und bei einer Deinstallation sauber wieder entfernt. Du kannst den Autostart jederzeit unter *Windows-Einstellungen → Apps → Autostart* ein- oder ausschalten.
- **Bestehende Daten bleiben erhalten:** Wenn du `woche.` vorher auf demselben Windows-PC im Browser genutzt hast, übernimmt die installierte Desktop-App deine Aufgaben, Zeiten und Ideen sofort automatisch.
- **Automatische Updates (Desktop):** Sobald am Ende einer Woche eine neue Version erscheint, weist dich `woche.` nach dem Start ruhig per Hinweis darauf hin – ein Klick auf **„Aktualisieren“** installiert das Update direkt.
- **Beenden:** Einfach das Fenster schließen oder oben rechts auf **`…`** → **App beenden** klicken.

---

## Option B: Klassisch im Browser starten (Windows, ohne Installation)

### Voraussetzungen

- **Betriebssystem:** Windows (mit dem vorinstallierten Windows PowerShell)
- **Browser:** ein aktueller Microsoft Edge, Google Chrome oder Mozilla Firefox
- **Kein Konto, kein Internet, keine Installation nötig:** `woche.` läuft vollständig lokal auf deinem Rechner.

### Anwendung starten

1. Öffne den Ordner von `woche.`.
2. Doppelklicke auf **`start.bat`**.

Die App startet auf deinem Computer und öffnet sich automatisch im Browser unter `http://127.0.0.1:4173/`.

- Läuft `woche.` bereits im Hintergrund, wird einfach die App im Browser geöffnet, ohne ein zweites Programm zu starten.
- Ist der Standard-Zugang (`4173`) bereits von einem anderen Programm belegt, weicht `woche.` automatisch auf einen freien Anschluss aus. Deine Daten bleiben trotzdem vollständig erhalten.

> **Tipp:** Starte `woche.` am besten immer über `start.bat` (oder den Autostart) statt die Datei `index.html` direkt anzuklicken. Nur so teilen sich alle Browser auf deinem Computer denselben Datenstand und es werden automatische Sicherungen angelegt.

---

## Automatischer Start mit Windows (optional)

Wenn `woche.` nach jeder Windows-Anmeldung direkt bereitstehen soll, kannst du den Autostart mit einem Doppelklick einrichten:

| Wunsch | Datei im Programmordner |
|---|---|
| Autostart einrichten | `autostart-installieren.bat` doppelklicken |
| Autostart wieder entfernen | `autostart-entfernen.bat` doppelklicken |

Nach dem Einrichten startet `woche.` beim Anmelden still im Hintergrund (ohne schwarzes Konsolenfenster) und öffnet sich im Browser.

> **Wichtig beim Verschieben des Ordners:** Wenn du den `woche.`-Ordner später an einen anderen Ort auf deinem Computer verschiebst, führe vorher `autostart-entfernen.bat` aus und danach am neuen Ort erneut `autostart-installieren.bat`.

---

## Anwendung beenden

Du hast drei einfache Möglichkeiten:

1. **Direkt in der App:** Klicke oben rechts auf **`…`** → **App beenden**.
2. **Ohne offenes Browserfenster:** Doppelklicke auf **`beenden.bat`** im Programmordner.
3. **Im gestarteten Konsolenfenster:** Drücke `Strg+C` oder schließe das Fenster.

Alle deine Aufgaben, Zeiten und Ideen bleiben beim Beenden selbstverständlich gespeichert.

---

## Ersteinrichtung

### Beispielwoche ausprobieren und entfernen

Beim allerersten Start zeigt dir `woche.` eine fertige **Beispielwoche** mit Aufgaben, festen Terminen und geparkten Ideen. So kannst du alle fünf Ansichten direkt kennenlernen.

Sobald du mit deinen eigenen Aufgaben starten möchtest:
1. Klicke oben rechts auf **`…`**.
2. Wähle **Alle Daten löschen** und bestätige.
3. Du kannst jederzeit über **`…`** → **Beispielwoche laden** wieder zur Demo zurückkehren (Achtung: das ersetzt deine aktuellen Daten).

### Hell- und Dunkelmodus wählen

`woche.` bietet zwei ruhige Darstellungen: das helle **„Wochenblatt“** und die dunkle **„Nachtausgabe“**.

1. Klicke oben rechts auf **`…`**.
2. Wähle unter **Darstellung** zwischen **System** (folgt automatisch Windows), **Hell** und **Dunkel**.

### Tagesrahmen festlegen

Der [Lückenlotse](planning-and-calendar.md#lückenlotse-was-passt-in-die-nächste-freie-lücke) rechnet standardmäßig zwischen **07:00 und 22:00 Uhr** mit freier Zeit. Wenn dein Tag früher beginnt oder früher endet, klicke in der Tagesansicht im Lückenlotsen auf **Tagesrahmen 07:00–22:00** und stelle Beginn und Ende nach deinem Rhythmus ein.

---

**Weiterlesen:** [Alltag mit `woche.` (Schritt-für-Schritt-Handbuch)](user-guide.md)



=== docs/user/ideas-inbox.md ===
# Ideen-Inbox (Ideenparkplatz)

Die **Ideen-Inbox** ist dein ruhiger Parkplatz für Gedanken, die noch keine geplante Aufgabe sind.

![Ideen-Inbox mit geparkten Ideen und Archiv](assets/screenshots/ideen.png)

---

## Welches Problem sie löst

Nicht jeder Gedanke ist schon ein Termin. Wer *„Familienausflug an den See“* oder *„Podcast über Gartenplanung anhören“* sofort mit Tag und Dauer planen muss, verstopft damit entweder seinen Wochenplan – oder vergisst den Gedanken ganz.

Die Ideen-Inbox nimmt solche Gedanken in Sekunden auf, ohne Tag, Dauer, Priorität oder Uhrzeit zu verlangen.

---

## Wie sie funktioniert

### 1. Idee von überall aus festhalten (`I`)

![Schnellerfassung einer Idee mit der Taste I](assets/screenshots/idee-parken.png)

- Drücke in einer beliebigen Ansicht die Taste **`I`**: Ein kleines Fenster öffnet sich, du tippst deinen Gedanken ein, drückst `Enter` – und bist sofort wieder dort, wo du warst.
- In der Ansicht **Ideen** (`5`) steht das Eingabefeld immer direkt oben.
- Nur der **Titel** ist Pflicht. Eine Notiz und eine Kategorie (`#kategorie`, z. B. `#reisen`, `#lernen`, `#kinder`) sind optional.
- Alles andere bleibt reiner Text: Wörter wie „morgen“ oder „1h“ werden in einer Idee bewusst *nicht* als Termin gelesen.

### 2. Komplett getrennt von deiner Wochenplanung

Ideen erscheinen **nicht** im Fokusmodus, blockieren **keine** Kalenderzeit und zählen **weder** zur Wochenlast noch zum Wochen-Wetter, zur Weichenstellung, zum Lückenlotsen oder zum Kipppunkt. Am Reiter **Ideen** zeigt eine kleine Zahl, wie viele Ideen aktuell offen sind.

### 3. Verwalten, durchsuchen und archivieren

- **Suchen:** Durchsuche deine Ideen nach Titel, Notiz oder Kategorie (`#kategorie`, Umlaute und Groß-/Kleinschreibung sind egal).
- **Bearbeiten:** Klicke auf eine beliebige Zeile, um Titel, Notiz oder Kategorie anzupassen.
- **Archivieren & Löschen:** Nicht mehr aktuelle Ideen kannst du archivieren (sie bleiben unten im aufklappbaren **Archiv** erhalten und lassen sich zurückholen) oder löschen – jeweils mit **Rückgängig**.

### 4. Aus einer Idee wird eine Aufgabe

Sobald eine Idee reif zum Planen ist:
1. Klicke auf **Zur Aufgabe** (direkt an der Idee oder im Ideen-Dialog).
2. Der normale Aufgabendialog öffnet sich – Titel, Notiz und Kategorie sind bereits übernommen.
3. Wähle jetzt Tag, Dauer, Priorität und optional Uhrzeit oder Frist und speichere.
4. Erst wenn du wirklich speicherst, wandert die Idee ins Archiv und merkt sich dort *„→ Aufgabe am …“*. Wenn du abbrichst, bleibt die Idee einfach geparkt.



=== docs/user/keyboard-shortcuts.md ===
# Tastaturkürzel

Du kannst `woche.` fast vollständig mit der Tastatur bedienen. Die wichtigsten Kürzel für deine aktuelle Ansicht stehen außerdem immer unten in der Fußzeile der App.

---

## Allgemeine Kürzel

| Taste | Aktion |
|---|---|
| **`1`** / **`2`** / **`3`** / **`4`** / **`5`** | Ansicht wechseln: **Tag** / **Woche** / **Kalender** / **Rückblick** / **Ideen** |
| **`N`** | Neue Aufgabe anlegen |
| **`S`** | Cursor in die **Schnellzeile** setzen (in Tag und Woche) |
| **`I`** | **Idee parken** – öffnet von überall das Ideen-Fenster (in der Ideen-Ansicht springt der Cursor ins Eingabefeld) |
| **`/`** | **Fokus-Suche** öffnen (in Tag und Woche); mit `#` gezielt nach einer Kategorie suchen |
| **`M`** | **Sehendes Umplanen**: öffnet den Verschieben-Dialog für die fokussierte Aufgabe (oder die aktuelle Fokusaufgabe) |
| **`←`** / **`→`** | Vorheriger / nächster Tag (in der Tagesansicht) bzw. vorherige / nächste Woche oder Zeitraum |
| **`T`** | Zurück zu **Heute** |
| **`Esc`** | Aktuelles Fenster, Menü oder aktive Suche schließen |
| **`Alt` + `Q`** | Oberstes offenes Fenster schließen (Aufgabendialog, Verschieben-Dialog, Ideen-Dialog, Import-Vorschau, Sicherungen oder Datenmenü) |

---

## In der Schnellzeile

| Taste | Aktion |
|---|---|
| **`Enter`** | Aufgabe sofort planen |
| **`Strg` + `Enter`** | Vollständigen Aufgabendialog mit allen erkannten Feldern öffnen |
| **`Esc`** | Eingabe leeren |

---

## In Dialogen und beim Verschieben

![Schutz vor ungespeicherten Änderungen beim Schließen mit Esc oder Alt+Q](assets/screenshots/dialog-schliessen.png)

- **Schutz vor Datenverlust (`Esc` / `Alt+Q`):** Wenn du im Aufgaben- oder Ideen-Dialog etwas geändert hast, verwirft der erste Druck auf `Esc` oder `Alt+Q` deine Eingabe *nicht* still. Es erscheint ein Hinweis (*Weiter bearbeiten* / *Verwerfen und schließen*); erst ein zweiter Druck verwirft. Beim Schließen wird nie etwas gespeichert oder gelöscht.
- **Im Verschieben-Dialog (`M`):** Mit `←` und `→` prüfst du die Tage der Woche inklusive Live-Auswirkung, `Enter` verschiebt die Aufgabe direkt, `Esc` oder `Alt+Q` schließt.
- **In der Weichenstellung:** Nach jeder Entscheidung bleibt der Fokus in der Liste, sodass du die nächste Aufgabe direkt mit `Enter` entscheiden kannst.

> **Warum `Alt+Q` und nicht `Strg+Q`?** In einigen Browsern beendet `Strg+Q` (bzw. `Cmd+Q` auf dem Mac oder `Strg+Umschalt+Q` in Firefox unter Windows) direkt das gesamte Browserfenster. `Alt+Q` ist unter Windows konfliktfrei; `AltGr+Q` (`@`) löst bewusst nichts aus. Auf dem Mac bleibt `Esc` der beste Weg.



=== docs/user/planning-and-calendar.md ===
# Planung, Kalender & Assistenten

Hier findest du jede Planungsfunktion von `woche.` im Detail – jeweils mit dem Problem, das sie löst, wie du sie bedienst und worauf du achten solltest.

---

## Die fünf Ansichten

Du wechselst oben in der Leiste oder mit den Zifferntasten **`1`** bis **`5`** zwischen den Ansichten. `woche.` merkt sich, welche Ansicht du zuletzt geöffnet hattest.

- **Tag (`1`):** Deine Standard-Startansicht mit Tagesfortschritt, Fokus-Panel, Tagesleiste Mo–So, Schnellzeile, Lückenlotse, Weichenstellung, Fristen im Blick, offener und erledigter Tagesliste sowie Tagesbalance und Kategorien.
- **Woche (`2`):** Das 7-Tage-Board von Montag bis Sonntag mit Wochenfortschritt, Fokus-Panel, Wochen-Wetter und Schnellzeile.
- **Kalender (`3`):** Zeitgenaue Tages-, Wochen- und Monatsansicht für feste Termine und flexible Aufgaben.
- **Rückblick (`4`):** Wochenauswertung mit Erledigungsquote, Fokuszeit pro Tag, Kategorien, erledigten Aufgaben und Zeitprotokoll.
- **Ideen (`5`):** Der [Ideenparkplatz](ideas-inbox.md) für Gedanken ohne Termin.

---

## Aufgaben, Kategorien und Prioritäten

**Welches Problem es löst:** Im Alltag mischen sich Arbeit, Familie, Haushalt, Finanzen, Gesundheit und Behörden. Ohne klare Struktur verliert man den Überblick, was wirklich wichtig ist und wohin die Zeit fließt.

**Bedienung:**
- Klicke auf **`+ Neue Aufgabe`** (`N`), auf das `+` einer Tagesspalte oder nutze die [Schnellzeile](#schnellzeile-eine-aufgabe-in-einem-satz).
- Jede Aufgabe hat Titel, Planungstag, Kategorie, geschätzte Dauer und Priorität (`Hoch`, `Normal`, `Niedrig`) sowie optional Notiz, feste Uhrzeit, Frist oder Wiederholung.
- Ein Klick auf eine Karte oder Tageszeile öffnet den vollständigen Aufgabendialog. Dort kannst du sie auch **duplizieren**, **erledigen / wieder öffnen** oder **löschen**.
- **Schutz vor versehentlichem Schließen:** Wenn du im Dialog etwas geändert hast und `Esc` oder `Alt+Q` drückst, fragt `woche.` einmal nach (*Weiter bearbeiten* / *Verwerfen und schließen*). Ein zweiter Druck verwirft.

![Aufgabendialog mit Frist, Kipppunkt und realistischer Dauer](assets/screenshots/task-dialog.png)

### Die 15 Kategorien

Jede Kategorie hat ein eigenes Symbol und eine eigene Farbe:

| Kategorie | Typische Beispiele | Kategorie | Typische Beispiele |
|---|---|---|---|
| **Arbeit** | Projekte, Meetings, Berichte | **Gesundheit** | Arzt, Sport, Training |
| **Familie & Kinder** | Abholen, Ausflüge, Eltern | **Glaube & Gebet** | Gebetszeiten, Andacht, Moschee/Kirche |
| **Privat** | Auto, Werkstatt, Friseur, Post | **Reisen & Ausflüge** | Flug, Hotel, Koffer packen, Ausflug |
| **Soziales** | Freunde treffen, Geburtstag | **Erholung** | Filmabend, Spaziergang, Pause |
| **Haushalt** | Einkauf, Putzen, Wäsche | **Lernen** | Kurs, Vokabeln, Bücher lesen |
| **Finanzen** | Steuer, Rechnungen, Bank | **Kreativ** | Fotobuch, Musik, Zeichnen |
| **Behörden & Papiere** | Amt, Anträge, Verträge | **Sonstiges** | Alles Übrige |
| **Orga** | Wochenplanung, Backup, Ablage | | |

---

## Schnellzeile: Eine Aufgabe in einem Satz

![Schnellzeile](assets/screenshots/quick-entry.png)

**Welches Problem es löst:** Für eine schnelle Aufgabe zwischendurch möchte man nicht jedes Mal ein ganzes Formular ausfüllen.

**Bedienung:** Drücke **`S`** (oder klicke in die Schnellzeile über der Tagesliste bzw. dem Wochenboard) und tippe alles in einer Zeile. `woche.` zeigt erkannte Angaben sofort als Chips an:

| Angabe | Beispiele |
|---|---|
| Tag | `heute`, `morgen`, `übermorgen`, `freitag`, `fr.`, `24.11.` |
| Dauer (mit Einheit) | `45min`, `1,5h`, `1h30` |
| Feste Uhrzeit | `um 16:30`, `16:30 Uhr`, `16 Uhr`, `@16:30` |
| Kategorie | `#finanzen`, `#gebet`, `#behörde` (auch abgekürzt wie `#fin`) |
| Hohe Priorität | `!` |
| Frist | `bis fr`, `bis morgen`, `bis 30.11.` |

- Ohne `#kategorie` schlägt `woche.` die Kategorie automatisch anhand eines kleinen Wörterbuchs und deiner früheren Aufgaben vor.
- **`Enter`** plant sofort, **`Strg+Enter`** öffnet den vollständigen Dialog mit allen erkannten Feldern, **`Esc`** leert das Feld.

**Möglichkeiten & Einschränkungen:** Zahlen ohne Einheit (wie „3 Kinder abholen“ oder „Kapitel 1:30“) bleiben bewusst unverändert im Titel stehen.

---

## Feste Termine, Kalender & wiederkehrende Aufgaben

![Kalender-Wochenansicht mit festen Terminen und Flexibel-Zeile](assets/screenshots/kalender-woche.png)

**Welches Problem es löst:** Viele Planer werfen Termine mit Uhrzeit und flexible Aufgaben durcheinander – oder verwechseln „dringend“ mit „um 14 Uhr“.

**Wie es funktioniert:**
- Jede Aufgabe ist entweder **flexibel** (irgendwann am Tag) oder hat eine **feste Uhrzeit** (Beginn + Dauer, z. B. Karate 16:30–17:30, Arzttermine, Gebete).
- Die **Priorität** ist davon völlig unabhängig: Sie sagt nur, wie wichtig etwas ist – nie, wann es stattfindet.
- Feste Termine stehen in jeder Liste ganz oben, sortiert nach Uhrzeit.
- Im **Kalender (`3`)** wechselst du zwischen **Tag**, **Woche** und **Monat**. Feste Termine stehen an ihrer Uhrzeit (Überschneidungen erscheinen nebeneinander und rot markiert), flexible Aufgaben oben in der Zeile **„Flexibel“**.
- **Direkt planen:** Ein Klick auf eine freie Uhrzeit im Kalender legt dort einen festen Termin an. Karten lassen sich per Ziehen auf eine Uhrzeit (wird fest) oder in die Zeile „Flexibel“ verschieben.

### Wiederkehrende Aufgaben (Serien)

Im Aufgabendialog unter **Wiederholung** kannst du Aufgaben wiederkehrend anlegen: **täglich**, an bestimmten **Wochentagen** (z. B. Mo + Fr), **alle 2 Wochen**, **monatlich** oder **individuell** (alle N Tage/Wochen/Monate), optional mit Enddatum und Zeitfenster.

- Jeder einzelne Termin wird separat abgehakt und zeitlich erfasst.
- Du kannst einen **einzelnen Termin** unabhängig ändern, verschieben oder **überspringen** – oder die ganze Serie anpassen (erledigte Termine bleiben dabei unverändert).
- **Serie ab hier beenden** stoppt alle künftigen Termine und lässt die Vergangenheit stehen.

**Einschränkungen:** „Dieser und alle folgenden Termine“ ändern ist nicht vorgesehen (dafür die Serie beenden und neu anlegen). Verpasste Serientermine landen bewusst nicht in der Weichenstellung – der nächste Termin ersetzt sie. Serien haben keine Frist.

---

## Sehendes Umplanen: Auswirkung vor dem Verschieben sehen

![Sehendes Umplanen: 7-Tage-Auswirkung mit Kapazitätspegel und Alternativtag](assets/screenshots/sehendes-umplanen.png)

**Welches Problem es löst:** Überbuchungen, doppelte Termine und gekippte Fristen entstehen meistens in dem Moment, in dem man eine Aufgabe plant oder verschiebt – bisher merkte man das aber erst hinterher.

**Wie es funktioniert:** Noch *bevor* du ablegst oder speicherst, prüft `woche.` vier Dinge gleichzeitig:
1. **Terminkollisionen** mit festen Terminen (inkl. Serien und Serien-Doppelungen am selben Tag),
2. **freie Lücken** im Tagesrahmen,
3. **Auslastung** gegen deine gelernte Tageskapazität,
4. **Frist-Dominoeffekte** auf *andere* offene Fristaufgaben – inklusive 1-Klick-Vorschlag für den frühesten konfliktfreien Alternativtag.

**Bedienung:**
- **Verschieben-Dialog (`M` oder Verschieben-Symbol):** Fokussiere eine offene Aufgabe in Tag oder Woche und drücke **`M`** (oder klicke auf das Verschieben-Symbol an der Aufgabe). Du siehst alle 7 Tage der Woche (mit Wochenwechsel und eigenem Datum), ihren Status (`passt`, `knapp`, `voll`, `Konflikt`, `nach Frist`, `vorbei`), eine feine Auslastungslinie und unten die genaue Begründung samt Alternativtag-Knopf (*„Besser: Fr, 20. Nov …“*). Mit `←`/`→` prüfst du Tage, `Enter` oder Klick verschiebt – immer mit **Rückgängig**. Funktioniert auch für einzelne Serientermine.
- **Ziehen mit Live-Vorschau:** Im Wochenboard zeigt jede Tagesspalte eine feine Auslastungslinie; beim Ziehen einer Karte leuchten alle 7 Spalten mit ihrem Live-Status auf und schraffieren Tage nach einer Frist. In der Tagesansicht kannst du offene Aufgaben direkt nach oben auf den 7-Tage-Streifen ziehen.
- **Im Aufgabendialog:** Wenn du Tag, Uhrzeit, Dauer, Kategorie oder Frist änderst, zeigt eine ruhige Zeile direkt unter dem Tag sofort die Auswirkung – bei Konflikten mit 1-Klick-Knopf auf den besten Alternativtag.

**Einschränkungen:** Frist-Dominoeffekte werden wie der Kipppunkt bis zu 21 Tage im Voraus geprüft. `woche.` bevormundet dich nie: Du kannst eine Aufgabe trotz Warnung bewusst auf jeden gewünschten Tag legen.

---

## Fristen mit Kipppunkt: Wann musst du spätestens anfangen?

![Fristen im Blick: Reisepass-Antrag, heute anfangen](assets/screenshots/kipppunkte.png)

**Welches Problem es löst:** Ein Abgabedatum am Freitag sagt noch nicht, wann du anfangen musst. Ist der Donnerstag voller Termine, war Mittwoch der letzte Tag, an dem ein Start noch gereicht hätte.

**Bedienung:**
- Trage im Aufgabendialog das Feld **Spätestens fertig** ein – oder schreibe in der Schnellzeile `bis fr`, `bis morgen` oder `bis 30.11.` (z. B. `Steuer bis fr 3h`).
- Planungstag und Frist bleiben getrennt: Der Tag sagt, wann du die Aufgabe vorhast; die Frist sagt, wann sie spätestens fertig sein muss.
- `woche.` rechnet rückwärts von der Frist den **Kipppunkt** aus – den letzten Tag, an dem ein Start mit deinen freien Lücken, deiner Tageskapazität und der realistischen Dauer noch reicht. Mehrere Fristen teilen sich dabei dieselbe Zeit.
- In der Tagesansicht von heute zeigt **Fristen im Blick** nur die Aufgaben, bei denen es jetzt darauf ankommt (Kipppunkt heute oder morgen, Zeit reicht nicht mehr, Frist vorbei) – mit direkten Knöpfen für **Heute anfangen** oder **Fokus wählen**.

**Einschränkungen:** Gilt für Einzelaufgaben (nicht für Serien) bis zu 21 Tage im Voraus. Ohne gelernte Tageskapazität zählen nur die freien Lücken (die App weist dann darauf hin, dass die Rechnung eher optimistisch ist). Nichts wird automatisch verschoben.

---

## Lückenlotse: Was passt in die nächste freie Lücke?

![Lückenlotse: nächste freie Lücke, passende Aufgaben und Tagesbilanz](assets/screenshots/lueckenlotse.png)

**Welches Problem es löst:** „3 Stunden frei“ klingen nach viel, sind zwischen Terminen und Abholzeiten aber oft fünf Stücke à 35 Minuten.

**Bedienung:**
- In der Tagesansicht berechnet der **Lückenlotse** ab jetzt alle freien Zeitfenster zwischen deinen festen Terminen innerhalb deines Tagesrahmens (Standard 07:00–22:00, im Panel anpassbar). Pausen unter 15 Minuten gelten als Übergang.
- Er schlägt bis zu drei flexible Aufgaben von heute vor, die realistisch (mit deinem Zeitfaktor) in die nächste Lücke passen – wichtige und oft gewanderte Aufgaben zuerst.
- Ein Klick auf einen Vorschlag wählt die Aufgabe im Fokus aus; der Timer startet erst auf deinen Klick.
- Unten steht eine ehrliche Tagesbilanz (*„Flexibel offen ≈ … frei ≈ …“*) und welche Aufgabe in keine einzelne Lücke passt.

**Einschränkungen:** Erscheint für heute und kommende Tage (vergangene Tage blenden ihn aus). Ein laufender Timer zählt bis zu seinem realistischen Ende als belegt.

---

## Weichenstellung: Liegengebliebenes bewusst entscheiden

![Weichenstellung für liegengebliebene Aufgaben](assets/screenshots/weichenstellung.png)

**Welches Problem es löst:** Unerledigte Aufgaben von gestern verschwinden in vielen Apps entweder still oder stapeln sich ungefragt als roter Berg auf heute.

**Bedienung:**
- In der Tagesansicht von heute erscheint **Liegen geblieben**, sobald es offene Einzelaufgaben aus den letzten 13 Tagen gibt.
- Ein Klick auf eine beliebige Zeile öffnet den vollständigen Aufgabendialog.
- Rechts entscheidest du pro Aufgabe: **Heute**, den vorgeschlagenen Tag (werktagsgerecht, fristbewusst, nach freier Kapazität), **Erledigt** oder **Loslassen** (entfernt Aufgabe samt Buchungen, mit *Rückgängig*).
- **Alle nach Vorschlag verteilen** übernimmt alle angezeigten Vorschläge auf einmal.
- Hat ein liegen gebliebener fester Termin am vorgeschlagenen Tag eine Überschneidung, warnt ein leiser Konflikthinweis direkt in der Zeile.
- **Wanderer:** Schiebst du eine Aufgabe mindestens dreimal von einem vergangenen Tag weiter, erscheint ein ruhiger Hinweis (*„4× gewandert“*) samt **Kleiner machen** (öffnet direkt die Schätzung).
- **Einklappen:** Mit **Einklappen** rechts im Kopf faltest du die Liste weg – es bleibt nur die Kopfzeile mit der Anzahl stehen.

![Eingeklappte Weichenstellung](assets/screenshots/weichenstellung-eingeklappt.png)

---

## Wochen-Wetter: Prognose aus deinem eigenen Tempo

![Wochen-Wetter](assets/screenshots/forecast.png)

**Welches Problem es löst:** Wer seine Woche plant, unterschätzt oft, wie lange Aufgaben wirklich dauern – und merkt die Überlastung erst am Donnerstagabend.

**Bedienung:**
- Aus deinen erledigten Aufgaben mit Fokus-Timer lernt `woche.` deinen **persönlichen Zeitfaktor** (insgesamt und je Kategorie, z. B. „Arbeit ×1,3“) und aus den letzten acht Wochen deine übliche **Tageskapazität**.
- In der Wochenansicht zeigt das **Wochen-Wetter** die Chance, dass dein Wochenplan aufgeht (*Heiter*, *Wechselhaft*, *Stürmisch*) sowie pro Tag den Status (*passt*, *knapp*, *voll*).
- **Klickbare Tage:** Klicke auf einen Tag im Wochen-Wetter, um direkt zu seiner Spalte im Wochenboard zu springen.
- **Auf heute holen** übernimmt liegengebliebene Aufgaben der laufenden Woche gesammelt.

**Einschränkungen:** Die Prognose startet nach **5 erledigten Aufgaben mit Timer**, die Tageskapazität nach **5 Tagen mit erfasster Arbeit**.

---

## Rückblick

![Rückblick mit Fokuszeit pro Tag und Kategorien](assets/screenshots/review.png)

**Welches Problem es löst:** Am Ende einer vollen Woche hat man oft das Gefühl, wenig geschafft zu haben – weil man nur sieht, was noch offen ist.

**Bedienung:**
- Öffne **Rückblick** (`4`), um deine abgeschlossene Woche in Ruhe zu betrachten: Erledigungsquote, gesamte Fokuszeit, deinen stärksten Tag, Fokuszeit pro Tag (geplant gegen erfasst), Verteilung nach Kategorien, alle erledigten Aufgaben und das vollständige Zeitprotokoll.
- Erledigte Aufgaben ohne Zeitbuchung bieten direkt **Zeit eintragen** an; mit **Wieder öffnen** holst du eine Aufgabe bei Bedarf zurück.
- Mit `←` und `→` blätterst du in frühere Wochen.



=== docs/user/README.md ===
# Benutzerhandbuch für `woche.`

**Ein ruhiger, lokaler Wochen-Tracker für alles, was du vorhast, und alles, was du geschafft hast.**

`woche.` plant deine Woche auf einem Blatt, misst nebenbei, wie lange Dinge bei dir wirklich dauern, und sagt dir ehrlich, ob dein Plan aufgeht – ganz ohne Konto, ohne Cloud und ohne laufende Kosten. Alle deine Daten bleiben auf deinem Computer.

![Tagesansicht mit laufendem Fokus-Timer, Tagesleiste, Schnellzeile und Lückenlotse](assets/screenshots/day-view.png)

<sub>Tagesansicht von heute: Fokus-Timer mit Suche, Tagesleiste, Schnellzeile und Lückenlotse. Alle Screenshots stammen aus der laufenden App mit erfundenen Beispieldaten.</sub>

---

## Wofür ist `woche.` gemacht?

Die meisten To-do-Listen kennen nur „offen“ und „erledigt“. Sie wissen nicht, dass eine geschätzte 30-Minuten-Aufgabe bei dir meistens 40 Minuten dauert. Sie merken auch nicht, dass der Donnerstag längst überbucht ist, dass dieselbe Aufgabe seit zwei Wochen von Tag zu Tag weitergeschoben wird oder dass eine Frist am Freitag schon heute einen Start braucht.

`woche.` lernt aus deinen eigenen Zeitbuchungen und macht genau diese Lücke zwischen Plan und Wirklichkeit sichtbar – ruhig und ohne zu belehren. Die App weiß nicht nur, *was* du erledigen willst, sie hilft dir zu entscheiden, **was du wann sinnvoll erledigen kannst**.

---

## Alle Anleitungen im Überblick

| Anleitung | Worum es geht |
|---|---|
| [Erste Schritte](getting-started.md) | Voraussetzungen, App starten und beenden, Autostart einrichten, Beispielwoche entfernen, Hell/Dunkel wählen |
| [Alltag mit `woche.`](user-guide.md) | Wie alles zusammenhängt und typischer Wochenablauf Schritt für Schritt |
| [Planung, Kalender & Assistenten](planning-and-calendar.md) | Tag, Woche, Kalender, Kategorien, Serien, Schnellzeile, Weichenstellung, Wochen-Wetter, Lückenlotse, Kipppunkt, Sehendes Umplanen und Rückblick |
| [Fokusmodus & Suche](focus-mode.md) | Fokussiert an heutigen Aufgaben arbeiten, Aufgaben durchsuchen und nach Kategorien (`#Gebe`) filtern |
| [Ideen-Inbox](ideas-inbox.md) | Gedanken ohne Termin parken (`I`), verwalten und später in Aufgaben verwandeln |
| [Zeiterfassung](time-tracking.md) | Fokus-Timer, Zeit manuell nachtragen und korrigieren, automatischer Tageswechsel |
| [Daten, Backup & mehrere Browser](data-backup-and-restore.md) | Export, Import, Zusammenführen, automatische Sicherungen und Nutzung in Chrome, Edge und Firefox |
| [Tastaturkürzel](keyboard-shortcuts.md) | Alle Shortcuts für schnelles Arbeiten ohne Maus |
| [Häufige Fragen & Einschränkungen](faq.md) | Antworten auf typische Alltagsfragen und was du bei der Nutzung wissen solltest |

---

## Erste Schritte in drei Schritten

1. **Starten:** Doppelklicke im Programmordner auf `start.bat`. `woche.` öffnet sich automatisch in deinem Browser.
2. **Umschauen:** Beim allerersten Start siehst du eine kleine Beispielwoche, damit du alle Ansichten direkt ausprobieren kannst.
3. **Eigene Woche starten:** Wenn du loslegen möchtest, öffne oben rechts das Menü **`…`** → **Alle Daten löschen** und trage deine erste Aufgabe über die Schnellzeile (`S`) oder **`+ Neue Aufgabe`** (`N`) ein.

Ausführliche Hinweise (inklusive Autostart bei Windows-Anmeldung) findest du unter [Erste Schritte](getting-started.md).

---

## Ansichten im Bild

| Wochenansicht mit Wochen-Wetter | Kalender (Woche) mit festen Terminen |
|---|---|
| ![Wochenansicht mit Board und Wochen-Wetter](assets/screenshots/week-view.png) | ![Kalender-Wochenansicht mit festen Terminen und Flexibel-Zeile](assets/screenshots/kalender-woche.png) |
| **Sehendes Umplanen (`M`)** | **Fristen im Blick (Kipppunkte)** |
| ![Sehendes Umplanen mit Kapazitätspegel und Alternativtag](assets/screenshots/sehendes-umplanen.png) | ![Fristen im Blick: Reisepass-Antrag, heute anfangen](assets/screenshots/kipppunkte.png) |
| **Ideen-Inbox** | **Rückblick** |
| ![Ideen-Inbox mit geparkten Ideen und Archiv](assets/screenshots/ideen.png) | ![Rückblick mit Fokuszeit pro Tag und Kategorien](assets/screenshots/review.png) |
| **Nachtausgabe (Dunkelmodus)** | **Handy: Tag, Woche, Ideen** |
| ![Wochenansicht im Dunkelmodus](assets/screenshots/week-dark.png) | <img src="assets/screenshots/mobile-day.png" alt="Tagesansicht auf dem Handy" width="32%"> <img src="assets/screenshots/mobile-week.png" alt="Wochenansicht auf dem Handy" width="32%"> <img src="assets/screenshots/mobile-ideen.png" alt="Ideen-Inbox auf dem Handy" width="32%"> |



=== docs/user/time-tracking.md ===
# Zeiterfassung

Zeiterfassung ist das Herzstück von `woche.`: Aus deinen realen Zeiten lernt die App deinen persönlichen Zeitfaktor und deine übliche Tageskapazität.

---

## Welches Problem sie löst

Viele Menschen schätzen eine Aufgabe auf 30 Minuten, brauchen in der Praxis aber 45 Minuten – ohne es zu merken. Gleichzeitig arbeitet man im Alltag nicht immer mit laufender Stoppuhr. `woche.` verbindet deshalb beides: einen ruhigen **Fokus-Timer** und das unkomplizierte **manuelle Nachtragen**.

---

## Arbeiten mit dem Fokus-Timer

1. Wähle im Fokus-Panel eine Aufgabe von heute (siehe [Fokusmodus & Suche](focus-mode.md)) und klicke auf **Fokus starten** – oder nutze den Play-Knopf direkt an einer heutigen Aufgabe.
2. Der Timer zählt live mit und zeigt deinen Fortschritt gegen die geplante Dauer.
3. Klicke auf **Stoppen** (oder hake die Aufgabe direkt ab): Die erfasste Zeit wird sofort als Zeitbuchung am heutigen Tag gespeichert.

**Praktische Details:**
- **Neuladen und Neustart:** Läuft ein Timer, kannst du die Seite neu laden oder den Browser neu starten – der Timer läuft zuverlässig weiter.
- **Arbeiten über Mitternacht:** Wenn ein Timer über Mitternacht läuft, wird die Sitzung beim Stoppen sauber an der lokalen Mitternacht geteilt und jedem Tag genau zugeordnet.
- **Überzeit:** Überschreitet deine Sitzung die geschätzte Dauer, meldet der Timer das ruhig.

---

## Zeit ohne Timer nachtragen und korrigieren

Du hast eine Aufgabe ohne Timer erledigt oder vergessen, ihn zu starten? Kein Problem:

1. Öffne die Aufgabe per Klick (bei erledigten Aufgaben ohne Zeit kannst du auch direkt auf **Zeit eintragen** klicken).
2. Scrolle im Aufgabendialog zum Bereich **Zeiterfassung**.
3. Gib die Dauer ein – erlaubt sind Minuten (`45`), Stunden:Minuten (`1:30`), Dezimalstunden (`1,5 h`) oder einer der Schnellwahl-Knöpfe (`15 Min`, `30 Min`, `45 Min`, `1 Std`, `wie geschätzt`).
4. Prüfe das Feld **Gearbeitet am** (Standard: der Tag der Aufgabe bzw. heute) und ergänze bei Bedarf eine kurze Notiz.
5. Klicke auf **Zeit eintragen** (oder drücke `Enter`).

- **Korrigieren & Löschen:** Jede einzelne Buchung lässt sich über das Stift-Symbol bearbeiten oder über das Papierkorb-Symbol löschen (mit **Rückgängig**).
- **Gleichberechtigt:** Timer-Buchungen und manuelle Nachträge zählen überall gleich – immer an dem Tag, an dem tatsächlich gearbeitet wurde.

---

## Automatischer Tageswechsel über Mitternacht

Bleibt `woche.` über Mitternacht geöffnet, wechselt die App von selbst auf den neuen Tag – du musst die Seite nicht neu laden:

- Tagesansicht, Heute-Markierungen, Tagesfortschritt, Lückenlotse, Kipppunkte und Wochen-Wetter aktualisieren sich automatisch.
- In der Nacht von Sonntag auf Montag springt die Wochenansicht in die neue Kalenderwoche.
- Hast du bewusst einen anderen Tag oder eine andere Woche betrachtet, bleibt diese Auswahl stehen – nur die Heute-Markierung wandert weiter.
- Ein laufender Fokus-Timer, offene Dialoge und angefangene Eingaben in der Schnellzeile bleiben unberührt.
- Was abends offen geblieben ist, wartet morgens automatisch in der **Weichenstellung**.

---

## Möglichkeiten & Einschränkungen

- **Laufender Timer blockiert manuelles Buchen derselben Aufgabe:** Solange der Timer für eine Aufgabe läuft, kannst du für dieselbe Aufgabe keine manuelle Zeit nachtragen – stoppe zuerst den Timer.
- **Sehr alte vergessene Timer:** Ein laufender Timer, der älter als 7 Tage ist, wird beim erneuten Öffnen nicht mehr übernommen.
- **Lernphase:** Das Wochen-Wetter nutzt deinen persönlichen Zeitfaktor ab **5 erledigten Aufgaben mit erfasster Zeit**, die Tageskapazität ab **5 Tagen mit erfasster Arbeit**.



=== docs/user/user-guide.md ===
# Alltag mit `woche.`

Diese Seite zeigt dir, wie die einzelnen Teile von `woche.` zusammenspielen und wie du die App durch deine Woche hindurch nutzt.

---

## Wie alles zusammenhängt

`woche.` trennt bewusst **vier Fragen**, die klassische To-do-Listen oft in einem einzigen Feld vermischen:

| Frage | Wo sie beantwortet wird | Was dabei *nicht* passiert |
|---|---|---|
| **Will ich das überhaupt?** | **Ideen-Inbox**: Gedanken ohne Tag, Dauer oder Priorität | Ideen zählen nicht zur Wochenlast, blockieren keine Kalenderzeit und erscheinen nicht im Fokus. |
| **Wann habe ich es vor?** | **Planungstag** einer Aufgabe (Board, Schnellzeile, Dialog) | Der Tag ist ein Vorhaben, keine Pflicht. Liegengebliebenes landet in der Weichenstellung statt still weiterzurutschen. |
| **Wann *muss* es fertig sein?** | optionale **Frist** → **Kipppunkt** | Die Frist verschiebt nichts von selbst – sie zeigt dir nur rechtzeitig, ab wann es eng wird. |
| **Wann *passiert* es?** | **feste Uhrzeit** (Termine, Gebete, Abholzeiten, auch als Serie) | Die Priorität sagt nie, wann etwas stattfindet, sondern nur, wie wichtig es ist. |

So wandert ein Gedanke bis zur erledigten Aufgabe:

```mermaid
flowchart LR
  I["💡 Idee<br/>(Inbox, ohne Termin)"] -- "Zur Aufgabe" --> T["Aufgabe<br/>Tag · Dauer · Priorität<br/>optional Frist / Uhrzeit"]
  T -- "Planungstag ist heute" --> F["Fokus<br/>nur Aufgaben von heute"]
  F -- "Timer / Nachtrag" --> Z["Zeiterfassung<br/>(Buchungen am Arbeitstag)"]
  Z -- "lernt" --> K["Zeitfaktor und Kapazität"]
  K --> W["Wochen-Wetter"] & L["Lückenlotse"] & P["Kipppunkt"] & S["Weichenstellung"] & U["Sehendes Umplanen"]
  C["Feste Termine und Serien"] --> L & P & U
  T -- "Tag vorbei, offen" --> S
  P -- "Heute anfangen" --> F
```

- **Zeiterfassung ist das Fundament:** Jede Buchung (ob mit Timer oder nachgetragen) merkt sich den Tag, an dem du wirklich gearbeitet hast. Daraus lernt `woche.` deinen **persönlichen Zeitfaktor** (z. B. „Arbeit ×1,3“) und deine übliche **Tageskapazität**. Davon leben Wochen-Wetter, Weichenstellung, Lückenlotse, Kipppunkt und Sehendes Umplanen.
- **Feste Termine strukturieren deinen Tag:** Einmalige Termine und wiederkehrende Routinen stehen im Kalender an ihrer festen Uhrzeit. Der Lückenlotse, der Kipppunkt und das Sehende Umplanen berücksichtigen genau diese belegten Blöcke.
- **Der Fokus gehört dem Heute:** Im Fokusmodus lassen sich immer nur Aufgaben starten, die für heute geplant sind.

---

## Dein Wochenablauf Schritt für Schritt

### 1. Sonntagabend oder Montagmorgen: Die Woche planen

1. Wechsle mit dem Reiter **Woche** (oder Taste `2`) in die Wochenansicht.
2. Tippe Aufgaben direkt in die **Schnellzeile** (`S`), zum Beispiel:
   - `Präsentation donnerstag 2,5h #arbeit`
   - `Steuer bis fr 2h #finanzen !`
   - `Karate freitag 16:30 Uhr 1h #familie`
   Drücke `Enter` zum sofortigen Planen – oder `Strg+Enter`, wenn du zusätzlich Notizen oder eine Wiederholung eintragen möchtest.
3. Prüfe oben im **Wochen-Wetter**, ob dein Plan realistisch ist und ob einzelne Tage überbucht sind.
4. Wenn ein Tag zu voll ist, klicke auf den Tag im Wochen-Wetter, um direkt zu seiner Spalte zu springen, und nutze **Sehendes Umplanen** (Taste `M`, Verschieben-Symbol oder Ziehen mit der Maus), um Aufgaben auf einen luftigeren Tag zu legen.

### 2. Morgens: Den Tag beginnen

1. `woche.` öffnet standardmäßig in der **Tagesansicht** von heute (`1`).
2. Ist von den letzten Tagen etwas offen geblieben, erscheint oben die **Weichenstellung („Liegen geblieben“)**:
   - Entscheide für jede Aufgabe: **Heute**, den vorgeschlagenen Tag, **Erledigt** oder **Loslassen** – oder klicke **Alle nach Vorschlag verteilen**.
   - Wenn du die Liste kurz ausblenden möchtest, klappe sie rechts im Kopf über **Einklappen** zusammen.
   - Taucht der Hinweis „gewandert“ auf, hilft **Kleiner machen**, die Aufgabe realistischer zu schneiden.
3. Erscheint **Fristen im Blick**, siehst du genau die Aufgaben, bei denen heute oder morgen die Entscheidung fällt, ob die Frist noch zu halten ist. Mit **Heute anfangen** holst du eine Aufgabe bewusst auf heute.

### 3. Tagsüber: Fokussiert arbeiten

1. Schau in den **Lückenlotsen**: Er zeigt dir deine nächste freie Lücke zwischen festen Terminen und schlägt bis zu drei flexible Aufgaben vor, die realistisch hineinpassen.
2. Klicke auf einen Vorschlag (oder wähle im Fokus-Panel per Liste oder Suche `/`) und starte den **Fokus-Timer**.
3. Wenn zwischendurch ein neuer Gedanke auftaucht: Drücke **`I`**, tippe die Idee kurz ein, drücke `Enter` – und arbeite ungestört weiter.
4. Bist du fertig, hake die Aufgabe ab. Hast du ohne Timer gearbeitet, kannst du die Dauer direkt im Aufgabendialog unter **Zeiterfassung** nachtragen.

### 4. Zwischendurch oder am Wochenende: Ideen sichten

1. Öffne die **Ideen-Inbox** (`5`).
2. Durchsuche deine geparkten Gedanken oder wähle eine reife Idee und klicke auf **Zur Aufgabe**.
3. Lege im Aufgabendialog Tag, Dauer und ggf. Uhrzeit oder Frist fest. Erst mit dem Speichern wandert die Idee ins Archiv.

### 5. Freitagabend oder Sonntag: Zurückblicken

1. Öffne den **Rückblick** (`4`).
2. Schau dir an, was du geschafft hast: Erledigungsquote, Fokuszeit pro Tag (geplant gegen erfasst), deinen stärksten Tag, die Verteilung nach Kategorien und alle Fokussessions.
3. Mit `←` und `→` kannst du auch frühere Wochen ansehen.

---

**Weiterlesen:** [Alle Planungsfunktionen, Kalender & Assistenten im Detail](planning-and-calendar.md)



