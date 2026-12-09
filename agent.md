# woche. — Repository-Landkarte für Agenten

Stand: 2026-12-09; Ausgangsquellstand `c53db0a` (develop nach PR #60) plus Zielatlas/Zielcockpit im aktuellen Änderungssatz. Pflegepflicht: [AGENTS.md](AGENTS.md).

## Einstieg und Aktualität

Zuerst diese Landkarte lesen; Git-Status/Branch, letzte Pflege von `agent.md` und danach geänderte Dateien prüfen. Bis zur Versionierung dieser Datei die oben genannte Revision als Vergleich nutzen. Nur betroffene Quellen/Schnittstellen nachlesen, nicht pauschal den 8000-Zeilen-Controller, generierte Doku oder alle Tests ausgeben. Der tatsächliche Code gewinnt. Aus diesem Überblick keine neu ausgeführte Vollprüfung ableiten.

## Produkt und Stack

Local-First-Wochenplanung: Aufgaben/Serien, Zeiterfassung/Fokus, Kalender, Rückblick, Ideen/Ziele und deterministische Planungsassistenten. Native HTML/CSS/**ES-Module ohne Framework oder Frontend-Bundler**. Zwei Betriebswege: lokaler **PowerShell-HTTP-Server** für Browser oder **Tauri-v2/Rust-App** für Desktop/Android. Keine Cloud-/Account-/LLM-Abhängigkeit; Daten bleiben lokal. npm für Qualität/Tauri/Scripts; pytest/Playwright, Cargo und MkDocs für Prüfungen/Doku.

Für einen auftragsbezogenen Einstieg: [ICM-System-Map](map/AGENTS.md) und [Übersicht](docs/developer/system-map.md); Bereichsverträge: [docs/](docs/CONTEXT.md), [scripts/](scripts/CONTEXT.md). Diese ergänzen, nicht ersetzen die folgenden Verträge.

## Datei-Landkarte

| Pfad | Zuständigkeit |
|---|---|
| `AGENTS.md` | Repositoryweite Agentenregeln, einschließlich der Pflicht zu knappen Changelog-Einträgen. |
| `index.html`, `styles.css` | Echter UI-DOM, Dialoge, inline SVG-Sprite; zentrales Hell-/Dunkel-Designsystem, Layout/Responsive/Motion. |
| `js/boot-check.js` | Klassischer Boot-/Modullade-Check vor ES-Modul `js/app.js`. |
| `js/app.js` | Controller: Zustand, Timer/Dialoge, Mutationen, sichtbare Views, Shared-Sync, Import/Export und Events. Reine Hilfsfunktionen am Ende für Browsertests auf `window`. |
| `js/state-model.js` | Schema/Seed/Normalisierung, Kategorien, bekannte Felder, Legacy-Zeitbuchungsmigration, Goal-Referenzen und `passThrough`. |
| `js/sync-merge.js` | `meta`/Revisionen, feldgenauer Record-/Occurrence-Merge, Tombstones, Gerätefelder, Shared-Dokument/Fingerprint. |
| `js/shared-store.js` | Gemeinsames Transportinterface: HTTP `/api/state`/Backups **oder** native Tauri-IPC; besitzt ETag, keine Fach-Mergelogik. |
| `js/time-entries.js`, `js/day-clock.js` | Buchungen/Summen/Mitternachtssplit und Tageswechsel bei Timeout/Resume. |
| `js/{calendar,recurrence,date-utils}.js` | Feste Uhrzeiten/flexible Aufgaben, Serientermine/Overrides und lokale Kalendertagsarithmetik. |
| `js/focus-policy.js`, `js/category-search.js` | Zentrale „Fokus nur heute“-Regel und `#Kategorie`-Suche. |
| `js/{quick-entry,ideas,goals}.js` | Schnellzeile, Ideen-Inbox, Idee→Ziel→Aufgaben (inkl. `ideaId`/ungeplante Entwürfe) und abgeleiteter Ziel-Fortschritt. |
| `js/insights.js` | Kalibrierung, Zeitfaktor, Kapazität/Forecast, deterministische Monte-Carlo-Prognose. |
| `js/{free-time,deadline,leftover-triage,plan-impact}.js` | Lückenlotse, Frist-Kipppunkte, Weichenstellung, gemeinsamer Planungskontext und Sehendes Umplanen. |
| `js/goal-dashboard.js`, `js/goal-dashboard-view.js` | Zielcockpit: reines Modell (Kennzahlen, Verlauf, Historie nur aus `createdAt`/`completedAt`/`sessions`/`meta`, Abhängigkeitsgraph, Zyklusprüfung, `normalizeDependsOn`) und reines Markup (HTML/SVG-Strings). Controller in `app.js` öffnet `#dashboardDialog` und bearbeitet nur `task.dependsOn`. |
| `js/{rhythm-memory,bow-wave,goal-runway}.js` | Wiederkehr-Gedächtnis, Vorwärtssimulation/Wellenbrecher und Ziel-Flugbahn/EDF-Vorrats-Allokator; reine Ableitung ohne eigenen Persistenz-Server. |
| `js/utils.js` | Kleine gemeinsame Primitives, HTML-Escaping/IDs. |
| `serve.ps1` | Loopback-TcpListener: Asset-Whitelist, Host-/Origin-/Headerprüfung, Shared-State-/Backup-API, Health/Shutdown, atomische Dateien. |
| `start.bat`, `start-hidden.vbs`, `beenden.*`, `autostart*` | Windows-Start, sauberes Beenden und Autostart für Browserbetrieb. |
| `src-tauri/src/{lib,main}.rs` | Tauri-Boot, Datenpfad, verwalteter StateStore, IPC, Desktop-Process-/optionales Updater-Plugin. |
| `src-tauri/src/storage.rs` | Native Parität zum PowerShell-Store: ETags, atomisches Schreiben, Validierung, Backups/Rotation und Storage-Tests. |
| `src-tauri/tauri.conf.json`, `src-tauri/capabilities/` | Desktop-/Mobile-Konfiguration, CSP, Fenster, Updater, Bundle-/Berechtigungsgrenzen. |
| `scripts/prepare-frontend.mjs` | Kopiert Frontend nach `dist/` und synchronisiert Cargo-Version aus `package.json`; kein Bundler. |
| `scripts/{generate-api-docs,bump-version,changelog-day}.mjs` | Generierte API-/Code-Doku, Versions-/Tagesrelease-Werkzeuge. |
| `tests/` | Echte App-/Modul-/Sync-/Server-/Featuretests, Lintconfig, Performance-/Audit-/Screenshot-Werkzeuge. |
| `docs/user/`, `docs/developer/` | Bedienung, Architektur/Datenmodell, Sync, Tests, Erweiterungs-/Releaseworkflow; `code-reference/` teils generiert. |
| `docs/feature-ideas.md`, `docs/synchronization-analysis.md`, `CHANGELOG.md` | Produktentscheidungen, historischer Sync-Kontext und knappe Unreleased-/Release-Änderungen. |
| `map/` | ICM-Teilkarte (Kernkarten, Impact-Index, generierter Index, Link-/Index-Werkzeuge); geprüft durch `tests/test_system_map.py`. |
| `.github/workflows/{quality,release}.yml` | Windows-Qualität inkl. native Storage-Tests bei Code-PRs nach `main` oder manuell; Desktop-/Android-/Weekly-Release. |

## Zustandsmodell und unbedingt erhaltene Verträge

- Gemeinsames Schema **`version:1`**, Collections **`tasks`, `sessions`, `ideas`, `categoryDefinitions`**, `tombstones`. `state` im Controller ist die Fachwahrheit; Rendern schreibt niemals Daten. Mutation → `saveState()` + `renderAll()`.
- **Ziele sind keine neue Top-Level-Liste:** in `state.ideas` mit `kind:"goal"`, `goalStatus`, `targetDate`; Aufgaben referenzieren `task.goalId` oder `task.ideaId`. Aufgaben mit `goalId`/`ideaId` (ohne `repeat`) dürfen `day: null` tragen (ungeplanter Vorrat); Idee→Ziel überführt ID und migriert verknüpfte Aufgaben von `ideaId` auf `goalId`. `goals.js`, `goal-runway.js`, `prepareImport`, `normalizeIdea/normalizeState` und `tests/{test_goals,test_optional_scheduling,test_goal_runway}.py` gemeinsam beachten.
- Optionales Aufgabenfeld **`dependsOn`** (Array von Task-IDs, max. 24, kein Selbstbezug, unbekannte IDs fallen in `normalizeState` weg; Schlüssel fehlt, solange nie gesetzt). Feld-LWW wie alle Taskfelder; Zyklen verhindert die UI (`wouldCreateCycle`), der Graph legt Restzyklen aus Merges trotzdem sichtbar ab. Keine erfundenen Abhängigkeiten oder Historien.
- Zeitbuchungen `sessions` sind die Wahrheit; `syncTrackedTime()` berechnet `task.spent`. Ältere separate Spent-Zähler werden zu Legacy-Buchungen normalisiert. Session-`date` ist tatsächlicher Arbeitstag, nicht automatisch aktueller Aufgabentag. UI-Erledigung läuft über `requestTaskCompletion` (`#completeTaskDialog`), sodass laufende Timer einmalig abgeschlossen und Undo erzeugte Buchungen wieder entfernt (`undoSessionIds`).
- Serie vs. Termininstanz: IDs `<seriesId>~YYYY-MM-DD`; Overrides/Completion/Spent pro Datum, Series-Regel und Occurrence-Metadaten gemeinsam behandeln. Deadline nur für Einzelaufgaben; `day`, `deadline` und feste `time` sind getrennte Begriffe.
- Datumsarithmetik mit lokalen Kalendertagen/`atNoon`, nicht `new Date('YYYY-MM-DD')` als UTC-Abkürzung; DST/Mitternachtstests erhalten. Fokus nur für offene Aufgaben von **heute**. Geräte-Timer muss Reload/Mitternacht korrekt überstehen.
- Reine Fachmodule bleiben **ohne DOM/Storage/implizite Zeit**; Eingaben wie `todayKey`/Uhrzeit injizieren. `renderAll()` baut einmal Index/Planungskontext und zeichnet nur sichtbare Ansicht; `renderAll({allViews:true})` für gezielte Tests.
- Browserkeys: gemeinsames Dokument `woche.tracker.v1`; `woche.device.v1` für `activeTimer`/`focusTaskId`. View/Theme/Calendar/Dayframe/Triage/Backup-Erinnerung/Rhythm-Snooze sind separate gerätelokale Einstellungen. Gerätefelder nicht zum Shared-State machen.

## Persistenz und Synchronisierung

1. Browser lädt/normalisiert `localStorage`; native App oder HTTP-API dient als gemeinsame **lokale** Datei. `saveState` liest vor Schreiben erneut, stempelt Änderungen und mergt; Storage-Events mergen statt blind zu ersetzen (Echo-Schutz).
2. `shared-store.js` erkennt `window.__TAURI__.core.invoke`. Nativ: `state_pull`, `state_push`, `list_backups`, `read_backup`; sonst HTTP `GET/PUT /api/state`, `GET /api/backups[/<name>]` mit `X-Woche-Client:1`, ETag/If-Match.
3. Pull bei Start/Focus/Visibility und alle 4s bei sichtbarer Ansicht. Push gebündelt (~400ms); Konflikt (`412` HTTP bzw. `status:"conflict"` nativ) → Merge/Retry. Transport-Ergebnisformen erhalten, keine zweite Merge-Implementierung in Rust/PowerShell erfinden.
4. Records tragen feld-/Occurrence-Zeitstempel in `meta`, gelöschte IDs Tombstones. Löschen schlägt ältere/gleichzeitige Änderungen; nur explizites `restoredAt > deletedAt` belebt wieder. Unbekannte Felder über `passThrough` erhalten; neue ungeprüfte Top-Level-Collections werden **nicht** automatisch recordweise synchronisiert.
5. Native/PowerShell-Store teilen `state.json` und Backupformat; Desktop standardmäßig `%LOCALAPPDATA%/woche` (andere OS entsprechende lokale Datenwurzel), `WOCHE_DATA_DIR` als Override. Atomisches Ersetzen/ETag/Backuprotation/konkurrierende Writer nicht lockern. Rust verwendet prozessspezifische Tempdatei; Backups max. 30, Standardintervall 10min.
6. Dialog merkt Basiszustand (`ui.dialogBase`): fremde andere Felder übernehmen, gleiches Feld → Konfliktwahl, gelöschte Aufgabe nicht still zurückbringen. Neue Task-Dialogfelder auch in `DIALOG_FIELDS`, ggf. `OCCURRENCE_DIALOG_FIELDS`, Form-/Record-Abbildung und Labels registrieren.

**Grenze:** keine automatische geräteübergreifende Cloud-/LAN-Synchronisierung. Ältere Architekturbeschreibungen zeigen teils nur PowerShell; aktueller `shared-store.js`/Rust-Adapter unterstützt auch Tauri. Keine echte Nutzer-`state.json`/Backups oder Browserdaten für Tests löschen/ersetzen.

## Erweiterungs-, UI- und Release-Regeln

- Neues JS-Modul: Datei → Import im Controller → **Whitelist in `serve.ps1`** → `BROWSER_MODULES` in `tests/test_server.py` → ggf. `window`-Export für Modultests. Sonst funktioniert Kopierbuild, aber Browserserver liefert 404.
- Neue Task-/Idea-Felder in Normalisierung/Known-Field-Sets, skalarem Merge und Dialogkonflikten prüfen; sichere Defaults, Schema v1 nicht beiläufig erhöhen.
- Neue Dialoge in `closeDialogNow` registrieren, Fokus synchron nach `showModal()`, Escape/Alt+Q erhalten. ID-basiertes Undo darf fremde spätere Änderungen nicht überschreiben.
- Design-Tokens in `styles.css`, Hell-/Dunkelmodus und Reduced Motion beachten; keine Fachlogik aus rein optischen Gründen ändern. Textauswahl nur über `--selection-bg`/`--selection-ink`. Ziele/Ideen sind ein **Atlas** (`#goalsIndex`/`#ideasList` als Index, `#goalsList`/`#ideaDetail` als Detail des gewählten Eintrags, `ui.selectedGoalId`/`ui.selectedIdeaId`, schmale Breite über `.atlas.is-detail`); Aktionen liegen im Detail (`data-goal-action`/`data-idea-action`), Mosaikzellen über `data-mosaic-task`. Titelkopie liest nur sichtbare Zeilen (`data-row-task`, Filter setzt `hidden`); Gruppenkopie per `data-copy-group` im `<summary>` (verhindert das Aufklappen). Erledigte Aufgaben im Rückblick öffnen den Aufgabendialog (`data-completed-open`).
- `#toast` ist ein `popover="manual"` und wandert bei offenem Modal in den obersten Dialog (`raiseToast`), sonst wäre „Rückgängig“ inert.
- Entwicklung laut `docs/developer/extending-and-workflow.md` auf Feature-/Docs-Branches aus `develop`, Conventional Commits; nicht auf `main` editieren. Nutzer-/Architekturänderungen in passende Handbücher/Unreleased aufnehmen.
- Version maßgeblich `package.json`; `prepare-frontend` synchronisiert Cargo, Tauri verweist auf Paketversion. Tagesrelease-/Weekly-Release-Regeln nicht durch beliebige Versionsbumps ersetzen. Updater wird nur bei konfiguriertem Signatur-Pubkey initialisiert; keine Signaturschlüssel veröffentlichen.

## Start und Prüfungen

```powershell
# Browserbetrieb unter Windows:
.\start.bat
# oder gezielt (Standard 4173, kann ausweichen):
powershell -NoProfile -File serve.ps1 -NoBrowser
# Qualität, kein Frontend-Build nötig:
npm ci
npm run lint
npm run secret-scan
python -m pip install -r tests/requirements.txt
python -m pytest tests/test_goals.py -q
# Vollständige Browser-/Modulsuite bei Kernänderungen:
python -m pytest tests -q
# Tauri / Rust-Parität:
npm run prepare:frontend
cargo test --manifest-path src-tauri/Cargo.toml --lib storage
npm run desktop:dev
# Dokumentation:
npm run docs:api
mkdocs build --strict
```

- `tests/conftest.py` startet echten PowerShell-Server mit temporärem `WOCHE_DATA_DIR`, standardmäßig `WOCHE_SHARED_STATE=off`, frischem Browserkontext (DE/Berlin). Shared-State-Tests aktivieren eigene Tempdatei. Nie gegen echte Nutzerdaten testen.
- Standardbrowser `WOCHE_BROWSER=msedge`, alternativ Chrome/Chromium; Testserver wählt standardmäßig einen freien Loopback-Port, `WOCHE_TEST_PORT` überschreibt ihn. 4341/4351 sind spezielle Shutdown-Testports. In WSL ist echter Windows-Server-/Browserlauf nicht automatisch gleichwertig.
- Fake-Clock-Tests nicht mit `requestAnimationFrame`-Warten blockieren; `wait_for_condition` nutzen. `xfail(strict=True)` bei behobenem Befund entfernen statt Tests an Fehler anzupassen.
- Schnelle lokale Vorprüfung: `actionlint`, `npm run lint`, `npm run secret-scan` und `python -m pytest tests/test_server.py -q`; versioniert als `.githooks/pre-commit` (LF, `100755`, `.gitattributes`), Aktivierung `git config core.hooksPath .githooks`. Unter Linux läuft die Suite mit `pwsh` als `powershell.exe` und `WOCHE_BROWSER=chrome`; `serve.ps1` baut die Modul-Whitelist plattformneutral mit `Join-Path`. Die vollständige Suite sowie PowerShell- und Rust-Prüfungen bleiben im Quality-Workflow; `gh act workflow_dispatch -W .github/workflows/quality.yml` ist mit Docker optional, bildet den Windows-Runner aber nicht immer exakt ab. GitHub startet Quality automatisch nur bei relevanten PRs nach `main`, sonst manuell.
- `npm run docs:api`/Screenshots/MkDocs können generierte Dateien ändern; nicht ungefragt in reine Docs-Map-Aufgabe einbeziehen. `npm run prepare:frontend` ersetzt `dist/` und kann Cargo-Version nachführen. Kein allgemeines `npm run build` vorhanden.

## Pflege und Abschluss

Bei **jeder Code-, Markup-, Style-, Config-, Build- oder Teständerung `agent.md` im selben Änderungssatz nachführen** (bei gleicher Architektur kurze „Letzte Pflege“). `CHANGELOG.md` bei jeder Projektänderung kurz unter `Unreleased` aktualisieren; Ergebnis/Nutzen nennen, Details knapp halten und Versionsregeln beachten. Bei Feature-Discovery-Runden alle gefundenen futuristischen Ideen in `docs/feature-ideas.md` grob mit **Titel + 1–2 Sätzen** dokumentieren, damit die nächste Runde sie kennt und gezielt bessere Ideen oder Kombinationen daraus entwickeln kann. Zustands-/Syncänderungen gegen beide Speicheradapter und passende Tests prüfen; relevante Entwickler-/Benutzerdoku zusätzlich pflegen. Eigenen Branch/Diff/Staging kontrollieren, fremde Änderungen erhalten, ausgeführte und ausgelassene Prüfungen benennen. Kein Commit/Push/Release ohne Auftrag.

## Letzte Pflege

2026-12-09 (Clipboard-Test): `test_copy_uses_real_browser_clipboard` vereinheitlicht CRLF aus der Windows-Zwischenablage vor dem Vergleich, damit die Quality checks auf `windows-latest` den kopierten Inhalt statt der Zeilenenden prüfen.

2026-12-09 (Tagesabschluss ergänzt): Zweite Übernahme desselben Tages (#61) in den bestehenden Abschnitt `0.1.1 – 2026-12-09` eingeordnet statt einer zweiten Version, gemäß „eine Version pro Übernahmetag“; `changelog:day` kennt dafür keinen Modus, daher Unreleased von Hand in den Tagesabschnitt verschoben, Übernahme-Commits (#60, #61) eingetragen und Links mit `npm run changelog:day -- --links-only` ergänzt. Version bleibt `0.1.1`; kein Merge, Git-Tag oder Release.

2026-12-09 (Zielatlas/Zielcockpit): Ziele- und Ideen-Ansicht als Atlas (Index + Detail, Sortierung, Statuszähler, Aufgabenmosaik, Aufgabenfilter, schmale Breite mit Zurück); optionales Zielcockpit `#dashboardDialog` mit `js/goal-dashboard{,-view}.js` (in `serve.ps1` und `BROWSER_MODULES` registriert); neues Taskfeld `dependsOn`; Textauswahl-Tokens für den Dunkelmodus; Toast als Top-Layer-Popover; versionierter Pre-Commit-Hook. Tests: `tests/test_goal_dashboard.py` (Ziele mit 0/1/30/150/600 Aufgaben, Historienquellen, Graph/Zyklen, Merge, Atlas, Auswahlkontrast, Hook) und angepasste Ideen-/Planungstests. Keine Version vorgezogen; Tagesabschluss erst am Übernahmetag mit `npm run changelog:day`.

2026-12-09: Nachprüfung der Aufgaben-UX inklusive synchroner Gruppenübernahme abgeschlossen (83 relevante Tests grün); Kategorie-Erweiterungsworkflow an `categoryDefinitions`/`DEFAULT_CATEGORIES` angeglichen. UI/UX-PR #59 ist auf dem noch offenen Vorgänger-PR #58 gestapelt; Tagesabschluss `0.1.1` für 2026-12-09 mit `npm run changelog:day` auf separatem Entwurfsbranch vorbereitet; Paket-/Cargo-Manifeste und Lockdateien sind synchron. Die tatsächlichen Übernahme-Commits in `develop` sind erst nach den genehmigten PR-Merges zu ergänzen; kein Merge oder Git-Tag wurde ausgeführt.

2026-12-08: Aufgaben-UX: neue Ziel-/Ideenaufgaben standardmäßig ungeplant, explizite Planungskarten; Zielaufgaben in einklappbaren, höhenbegrenzten Gruppen (Offen-Zustand vor DOM-Austausch synchron erfassen, nicht über verzögerte `toggle`-Events) und Titelkopie in beiden Ansichten (Clipboard mit manuellem Dialog-Fallback). `categoryDefinitions` ist eine optionale v1-Record-Collection mit Feldstempeln/Tombstones in `sync-merge.js`; stabile Standard-/`cat-*`-IDs, Namensänderung und Archivierung ohne Referenzmigration, `sonstiges` bleibt verfügbar. `state-model.js` normalisiert Definitionen, `configureCategories` leitet den Live-Katalog ab; Importvorschau verändert diesen nicht. Suche/Schnellaufnahme dynamisch, Ausgabe nutzerdefinierter Namen HTML-escaped. PowerShell-/Rust-Validatoren akzeptieren die optionale Liste. Dunkelmodus nutzt lesbare Kategorie-Textfarbe, hellere Sekundär-/Signalfarben, kräftigere Konturen und keine Text-Abblendung bei erledigten Einträgen. Regressionen: `tests/test_task_management_ux.py` plus Kategorien-/Suche-/Schnellaufnahme-/Design-/Goals-/Merge-Suiten; Browserprüfungen in isolierten Kontexten, niemals Nutzerdateien. Ältere Clients vor dieser Erweiterung können eigene Kategoriezuordnungen nicht verlustfrei bearbeiten.

2026-12-08: Regel ergänzt, künftig alle gefundenen futuristischen Ideen in `docs/feature-ideas.md` grob (Titel + 1–2 Sätze) festzuhalten, damit Folgerunden gezielt bessere Alternativen oder Kombinationen erfinden können. Zuvor: Dependabot-Updates (`setup-android` v4, `eslint` ^10.16.0, `@tauri-apps/cli` ^2.13.0, `playwright` >= 1.65.3), Fix 1 (`#completeTaskDialog` Pflicht-Zeiterfassung ohne Doppelbuchung mit Undo-Rollback), Fix 2 (optionale Aufgabenplanung `day: null` mit `ideaId`/`goalId` inkl. `prepareImport`-Unterstützung), Feature-Discovery Runde 5 mit Gewinner `js/goal-runway.js` (Ziel-Flugbahn, EDF-Kapazitätsprüfung, `#poolDialog` über Taste `U` / `#weekPoolBtn`, Rücklegen in `#moveDialog` und Zifferntaste `6`) sowie systematische UI-Verfeinerung (Hallmark-Tokens/`overflow-x: clip`, Astryx-Disabled-/Fokuskanäle, `21st review` 0 Fehler, Hairline-Horizon-Grafik in `#goalsView`, Unslop-Redline) ergänzt.

2026-12-06: Quality-Workflow auf relevante Main-PRs/manuelle Läufe begrenzt, Testserver-Ports dynamisch gewählt, Browser-Modulliste abgeglichen und schnelle lokale Prüfungen dokumentiert. ICM-Teilkarte `map/` (Dokument, Gerät, Store, Sync; generierter Index, Link-/Index-Werkzeuge) sowie Bereichsverträge `docs/CONTEXT.md` und `scripts/CONTEXT.md` ergänzt; produktive Pfade und Datenverträge unverändert. `tests/test_system_map.py` prüft Map-Links, Index und Zitat-Anker; `map/**` löst den Quality-Workflow aus. `combined_readme.md` entfernt; Dev-Abhängigkeiten `cross-spawn` 7.1.2 und `minimatch` 11.0.10 in `package-lock.json` übernommen. `serve.ps1` berechnet `$serverBuild` direkt über `.NET` SHA256 statt `Get-FileHash` (verhindert `PSModulePath`-Konflikt unter `pwsh`/CI), prüft freie Ports vor HTTP-Probes per `Test-PortInUse`, und `wait_health` bricht bei vorzeitigem Serverende sofort mit Prozessausgabe ab. `AGENTS.md` verlangt knappe Unreleased-Einträge.
