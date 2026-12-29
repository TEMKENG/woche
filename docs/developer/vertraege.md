# Verträge für Zustand, Sync, UI und Tests

Nur lesen, wenn die Aufgabe Zustand/Schema, Synchronisierung, Dialoge, Release oder Testinfrastruktur berührt. Einstieg: `agent.md` im Repository-Root.

## Zustandsmodell und unbedingt erhaltene Verträge

- Gemeinsames Schema **`version:1`**, Collections **`tasks`, `sessions`, `ideas`, `categoryDefinitions`**, `tombstones`. `state` im Controller ist die Fachwahrheit; Rendern schreibt niemals Daten. Mutation → `saveState()` + `renderAll()`.
- **Ziele sind keine neue Top-Level-Liste:** in `state.ideas` mit `kind:"goal"`, `goalStatus`, `targetDate`; Aufgaben referenzieren `task.goalId` oder `task.ideaId`. Aufgaben mit `goalId`/`ideaId` (ohne `repeat`) dürfen `day: null` tragen (ungeplanter Vorrat); Idee→Ziel überführt ID und migriert verknüpfte Aufgaben von `ideaId` auf `goalId`. `goals.js`, `goal-runway.js`, `prepareImport`, `normalizeIdea/normalizeState` und `tests/{test_goals,test_optional_scheduling,test_goal_runway}.py` gemeinsam beachten.
- Schema v1: `cancelledAt` ist eine endliche Zahl (Epoch-ms) oder explizit `null` beim Reaktivieren. Nach Feld-Merge gewinnt der spätere Zeitpunkt gegenüber `completedAt` (Gleichstand: erledigt). Alt-Clients sehen die Aufgabe offen, erhalten unbekannte Felder über `passThrough`. Nur einzelne Termine verwenden `skipped`, nicht die Serie. `isOpen` steuert Planung/Fokus, `isSettled` die Freigabe, `done` den Erfolg. Sitzungen bleiben erhalten. `woche.hideCancelled` ist lokal.
- Optionales Aufgabenfeld **`dependsOn`** (Array von Task-IDs, max. 24, kein Selbstbezug, unbekannte IDs fallen in `normalizeState` weg; Schlüssel fehlt, solange nie gesetzt). Feld-LWW wie alle Taskfelder; Zyklen verhindert die UI (`wouldCreateCycle`), der Graph legt Restzyklen aus Merges trotzdem sichtbar ab. Keine erfundenen Abhängigkeiten oder Historien.
- Zeitbuchungen `sessions` sind die Wahrheit; `syncTrackedTime()` berechnet `task.spent`. Ältere separate Spent-Zähler werden zu Legacy-Buchungen normalisiert. Session-`date` ist tatsächlicher Arbeitstag, nicht automatisch aktueller Aufgabentag. UI-Erledigung läuft über `requestTaskCompletion` (`#completeTaskDialog`), sodass laufende Timer einmalig abgeschlossen und Undo erzeugte Buchungen wieder entfernt (`undoSessionIds`).
- Serie vs. Termininstanz: IDs `<seriesId>~YYYY-MM-DD`; Overrides/Completion/Spent pro Datum, Series-Regel und Occurrence-Metadaten gemeinsam behandeln. Deadline nur für Einzelaufgaben; `day`, `deadline` und feste `time` sind getrennte Begriffe.
- Datumsarithmetik mit lokalen Kalendertagen/`atNoon`, nicht `new Date('YYYY-MM-DD')` als UTC-Abkürzung; DST/Mitternachtstests erhalten. Fokus nur für offene Aufgaben von **heute**. Geräte-Timer muss Reload/Mitternacht korrekt überstehen.
- Reine Fachmodule bleiben **ohne DOM/Storage/implizite Zeit**; Eingaben wie `todayKey`/Uhrzeit injizieren. `renderAll()` baut einmal Index/Planungskontext und zeichnet nur sichtbare Ansicht; `renderAll({allViews:true})` für gezielte Tests.
- Browserkeys: gemeinsames Dokument `woche.tracker.v1`; `woche.device.v1` für `activeTimer`/`focusTaskId`. View/Theme/Calendar/Dayframe/Triage/Backup-Erinnerung/Rhythm-Snooze sind separate gerätelokale Einstellungen. Gerätefelder nicht zum Shared-State machen.

### Datenvalidierung

`src/validation.js` ist die Quelle der Zod-Mini-Schemas. `npm run build` erzeugt das lokale ES-Modul `js/validation.js` inklusive MIT-Lizenz. Nach `npm ci` prüft `npm run build:check` auch dieses Modul. Keine externe Laufzeitquelle.

Beim Laden prüft `normalizeState` die Aufgabenliste und überspringt ungültige Einträge. `prepareImport` prüft zusätzlich Exportkennung, Version, Listen und Referenzen mit deutschen Fehlermeldungen. Zod prüft nur die Eingabe; die Normalisierung arbeitet mit den Originaldatensätzen, damit `passThrough` unbekannte Felder und Revisionen erhält. Fachregeln für Serien, Termine und Abhängigkeiten bleiben in den Fachmodulen.

## Persistenz und Synchronisierung

1. Browser lädt/normalisiert `localStorage`; native App oder HTTP-API dient als gemeinsame **lokale** Datei. `saveState` liest vor Schreiben erneut, stempelt Änderungen und mergt; Storage-Events mergen statt blind zu ersetzen (Echo-Schutz).
2. `shared-store.js` erkennt `window.__TAURI__.core.invoke`. Nativ: `state_pull`, `state_push`, `list_backups`, `read_backup`; sonst HTTP `GET/PUT /api/state`, `GET /api/backups[/<name>]` mit `X-Woche-Client:1`, ETag/If-Match.
3. Pull bei Start/Focus/Visibility und alle 4s bei sichtbarer Ansicht. Push gebündelt (~400ms); Konflikt (`412` HTTP bzw. `status:"conflict"` nativ) → Merge/Retry. Transport-Ergebnisformen erhalten, keine zweite Merge-Implementierung in Rust/PowerShell erfinden.
4. Records tragen feld-/Occurrence-Zeitstempel in `meta`, gelöschte IDs Tombstones. Löschen schlägt ältere/gleichzeitige Änderungen; nur explizites `restoredAt > deletedAt` belebt wieder. Unbekannte Felder über `passThrough` erhalten; neue ungeprüfte Top-Level-Collections werden **nicht** automatisch recordweise synchronisiert.
5. Native/PowerShell-Store teilen `state.json` und Backupformat; Desktop standardmäßig `%LOCALAPPDATA%/woche` (andere OS entsprechende lokale Datenwurzel), `WOCHE_DATA_DIR` als Override. Atomisches Ersetzen/ETag/Backuprotation/konkurrierende Writer nicht lockern. Rust verwendet prozessspezifische Tempdatei; Backups max. 30, Standardintervall 10min.
6. Dialog merkt Basiszustand (`ui.dialogBase`): fremde andere Felder übernehmen, gleiches Feld → Konfliktwahl, gelöschte Aufgabe nicht still zurückbringen. Neue Task-Dialogfelder auch in `DIALOG_FIELDS`, ggf. `OCCURRENCE_DIALOG_FIELDS`, Form-/Record-Abbildung und Labels registrieren.

**Temporärer Handyzugriff** – Nur die Desktop-App startet auf ausdrückliche Aktion einen separaten HTTP-Dienst an der privaten IPv4-Adresse auf einem dynamischen Port. `phone_start` erzeugt lokal einen QR-Code mit einem zufälligen Sitzungsschlüssel im URL-Fragment. Der Browser entfernt das Fragment und sendet den Schlüssel im Header `X-Woche-Phone`. Der Dienst prüft Host, Origin, Schlüssel, erste Client-IP und die Laufzeit von 60 Minuten. Die Verbindung ist unverschlüsselt und setzt ein vertrauenswürdiges Netz voraus. `phone_stop` beendet die Freigabe.

`GET /` und `GET /phone.js` liefern die Oberfläche. `POST /tasks` nimmt höchstens 16 KiB JSON an. Der IPC-Kanal und `phone_reply` vermitteln nur die Aktionen `list` und `save`. Der Desktop-Controller liefert offene Tagesaufgaben und Kategorien, vergleicht jedes Feld mit dem Ausgangsstand und erlaubt nur Titel, Tag, Kategorie, Priorität, Dauer und Notizen. Er speichert über `saveState` und `syncSharedNow` mit ETag-Prüfung. Bei Serienterminen bleiben Tag und Uhrzeit fest. Dieselbe Änderungs-ID legt bei Wiederholung keine zweite Aufgabe an. Keine Backup-, Datei-, Lösch- oder Timer-API. `windows/serve.ps1` bleibt an Loopback gebunden.

**Grenze:** keine automatische geräteübergreifende Cloud-/LAN-Synchronisierung. Ältere Architekturbeschreibungen zeigen teils nur PowerShell; aktueller `shared-store.js`/Rust-Adapter unterstützt auch Tauri. Keine echte Nutzer-`state.json`/Backups oder Browserdaten für Tests löschen/ersetzen.

## Erweiterungs-, UI- und Release-Regeln

- Neues JS-Modul: Datei → Import in `src/app/00-kopf.js` → `npm run build` → **Whitelist in `windows/serve.ps1`** → `BROWSER_MODULES` in `tests/test_server.py` → ggf. `window`-Export für Modultests. Sonst funktioniert Kopierbuild, aber Browserserver liefert 404.
- Neue Task-/Idea-Felder in Normalisierung/Known-Field-Sets, skalarem Merge und Dialogkonflikten prüfen; sichere Defaults, Schema v1 nicht beiläufig erhöhen.
- Neue Dialoge in `closeDialogNow` registrieren, Fokus synchron nach `showModal()`, Escape/Alt+Q erhalten. ID-basiertes Undo darf fremde spätere Änderungen nicht überschreiben.
- Design-Tokens in `src/styles/01-basis-und-tokens.css`, Hell-/Dunkelmodus und Reduced Motion beachten; keine Fachlogik aus rein optischen Gründen ändern. Textauswahl nur über `--selection-bg`/`--selection-ink`. Ziele/Ideen sind ein **Atlas** (`#goalsIndex`/`#ideasList` als Index, `#goalsList`/`#ideaDetail` als Detail des gewählten Eintrags, `ui.selectedGoalId`/`ui.selectedIdeaId`, schmale Breite über `.atlas.is-detail`); Aktionen liegen im Detail (`data-goal-action`/`data-idea-action`), Mosaikzellen über `data-mosaic-task`. Titelkopie liest nur sichtbare Zeilen (`data-row-task`, Filter setzt `hidden`); Gruppenkopie per `data-copy-group` im `<summary>` (verhindert das Aufklappen). Erledigte Aufgaben im Rückblick öffnen den Aufgabendialog (`data-completed-open`).
- `#toast` ist ein `popover="manual"` und wandert bei offenem Modal in den obersten Dialog (`raiseToast`), sonst wäre „Rückgängig“ inert.
- Entwicklung laut `docs/developer/extending-and-workflow.md` auf Feature-/Docs-Branches aus `develop`, Conventional Commits; nicht auf `main` editieren. Nutzer-/Architekturänderungen in passende Handbücher/Unreleased aufnehmen.
- Version maßgeblich `package.json`; `prepare-frontend` synchronisiert Cargo, Tauri verweist auf Paketversion. Tagesrelease-/Weekly-Release-Regeln nicht durch beliebige Versionsbumps ersetzen. Updater wird nur bei konfiguriertem Signatur-Pubkey initialisiert; keine Signaturschlüssel veröffentlichen.

## Testinfrastruktur

- `tests/conftest.py` startet echten PowerShell-Server mit temporärem `WOCHE_DATA_DIR`, standardmäßig `WOCHE_SHARED_STATE=off`, frischem Browserkontext (DE/Berlin). Shared-State-Tests aktivieren eigene Tempdatei. Nie gegen echte Nutzerdaten testen.
- Standardbrowser `WOCHE_BROWSER=msedge`, alternativ Chrome/Chromium; Testserver wählt standardmäßig einen freien Loopback-Port, `WOCHE_TEST_PORT` überschreibt ihn. 4341/4351 sind spezielle Shutdown-Testports. In WSL ist echter Windows-Server-/Browserlauf nicht automatisch gleichwertig.
- Fake-Clock-Tests nicht mit `requestAnimationFrame`-Warten blockieren; `wait_for_condition` nutzen. `xfail(strict=True)` bei behobenem Befund entfernen statt Tests an Fehler anzupassen.
- Schnelle lokale Vorprüfung: `actionlint`, `npm run lint`, `npm run secret-scan` und `python -m pytest tests/test_server.py -q`; versioniert als `.githooks/pre-commit` (LF, `100755`, `.gitattributes`), Aktivierung `git config core.hooksPath .githooks`. Unter Linux läuft die Suite mit `pwsh` als `powershell.exe` und `WOCHE_BROWSER=chrome`; `windows/serve.ps1` baut die Modul-Whitelist plattformneutral mit `Join-Path`. Die vollständige Suite sowie PowerShell- und Rust-Prüfungen bleiben im Quality-Workflow; `gh act workflow_dispatch -W .github/workflows/quality.yml` ist mit Docker optional, bildet den Windows-Runner aber nicht immer exakt ab. GitHub startet Quality automatisch nur bei relevanten PRs nach `main`, sonst manuell.
- `npm run docs:api` aktualisiert die Referenz aus dem Quellcode. Screenshots nur gezielt erneuern. `npm run prepare:frontend` ersetzt `dist/` und kann Cargo-Version nachführen. `npm run build` bündelt Zod Mini mit den Schemas und verkettet `src/app` → `js/app.js` und `src/styles` → `styles.css`.

### Icons (Schema v1)

`icon` auf Aufgaben und Ideen (einschließlich Zielen) ist `null` oder ein Schlüssel gemäß `^[a-z0-9-]{1,40}$`. Unbekannte gültige Schlüssel bleiben bei Import und Sync erhalten. Nur `js/icons.js` kennt die darstellbaren Pfade. Neue Aufgaben kopieren den Schlüssel einmalig; Serientermine zeigen das Symbol der Serie ohne Override. Entfernen schreibt `null` mit Feldrevision.
